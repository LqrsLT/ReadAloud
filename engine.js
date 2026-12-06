// Kokoro on this PC's GPU, inside the background page. See .claude/docs/architecture.md.

import { env, KokoroTTS } from './vendor/kokoro/kokoro.web.js';
import { Mp3Encoder } from './vendor/lamejs/lamejs.js';
import { GPU_MAX_CHARS, hasWords, splitForModel } from './text.js';

// ONNX Runtime from the extension itself: extensions may not load remote code.
env.wasmPaths = new URL('./vendor/kokoro/', import.meta.url).href;

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const DTYPE = 'fp32';
export const SAMPLE_RATE = 24000;
// Below this level a sample counts as silence.
export const SILENCE_LEVEL = 0.005;
// The CPU reads long text cleanly, the GPU only short pieces.
const MAX_PIECE = { webgpu: GPU_MAX_CHARS, wasm: 300 };
// A piece takes well under a second on the GPU. One silent this long is hung.
const HANG_MS = { webgpu: 60_000, wasm: 10 * 60_000 };
// Mono at 48 kbps: clear speech at about 21 MB an hour.
const MP3_KBPS = 48;
const MP3_BLOCK = 1152;
// The pause at a cut inside a piece of text, as long as the one at a comma.
const JOIN_PAUSE_SAMPLES = Math.round(0.15 * SAMPLE_RATE);

export const state = {
  phase: 'idle', // idle | loading | ready | error
  progress: 0, // share of the model download done
  device: null, // webgpu | wasm
  gpuProblem: null, // why it runs on the CPU, if it does
  error: null,
  // Seconds of speech made per second of work, averaged over recent text.
  realtime: null,
};

const handlers = { progress: () => {}, fatal: (reason) => console.error(reason) };
export const setHandlers = (next) => Object.assign(handlers, next);

// ONNX Runtime keeps its GPU device to itself, and a broken device's runs still resolve
// with garbage. Keep a handle on the device it asks for, to check each run.
let gpuDevice = null;
let gpuLost = null;
if (globalThis.GPUAdapter) {
  const requestDevice = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await requestDevice.apply(this, args);
    device.lost.then((info) => {
      gpuLost = `GPU device lost: ${info.message}`;
    });
    gpuDevice = device;
    return device;
  };
}
const GPU_ERRORS = ['validation', 'out-of-memory', 'internal'];

// Runs `work` and resolves to the first GPU error it caused, or null. Scopes pop
// innermost first, so the cause comes before the errors it led to.
const gpuErrorOf = async (work) => {
  const device = gpuDevice;
  if (!device) return work().then(() => null);
  for (const filter of GPU_ERRORS) device.pushErrorScope(filter);
  let failure;
  try {
    await work();
  } catch (err) {
    failure = err;
  }
  const errors = await Promise.all(GPU_ERRORS.map(() => device.popErrorScope().catch(() => null)));
  const error = errors.find(Boolean);
  if (error) return `${error.constructor.name}: ${error.message}`;
  if (gpuLost) return gpuLost;
  if (failure) throw failure;
  return null;
};

const message = (err) => String(err?.message ?? err);

let loading = null;

// Loads the model (downloading it the first time) and runs it once to compile the shaders.
export const load = (voice) => {
  loading ??= start(voice).catch((err) => {
    loading = null;
    state.phase = 'error';
    state.error = message(err);
    throw err;
  });
  return loading;
};

const start = async (voice) => {
  state.phase = 'loading';
  state.error = null;
  const files = new Map();
  const progress_callback = (info) => {
    if (info.status !== 'progress') return;
    files.set(info.file, [info.loaded, info.total]);
    // The model file is nearly all of it; until it reports, the small files would read as done.
    if (![...files.keys()].some((file) => file.endsWith('.onnx'))) return;
    let loaded = 0;
    let total = 0;
    for (const [l, t] of files.values()) {
      loaded += l;
      total += t;
    }
    state.progress = total > 0 ? loaded / total : 0;
    handlers.progress(state.progress);
  };
  const open = async (device) => {
    const tts = await KokoroTTS.from_pretrained(MODEL_ID, { dtype: DTYPE, device, progress_callback });
    await tts.generate('Ready.', { voice });
    state.device = device;
    state.phase = 'ready';
    state.progress = 1;
    handlers.progress(1);
    return tts;
  };

  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  if (adapter) {
    try {
      return await open('webgpu');
    } catch (err) {
      console.warn('[kokoro] WebGPU failed, falling back to the CPU', err);
      state.gpuProblem = `WebGPU failed: ${message(err)}`;
    }
  } else {
    state.gpuProblem = navigator.gpu
      ? 'no WebGPU adapter (is the GPU blocklisted? see about:support)'
      : 'WebGPU is off (about:config, dom.webgpu.enabled)';
  }
  // Same precision on the CPU: the same model file, no second download.
  return open('wasm');
};

let queue = Promise.resolve();

// Reads `text` into MP3 audio. One request at a time: the model is not re-entrant.
export const speak = (text, { voice, speed, signal }) => {
  const job = queue.then(() => run(text, voice, speed, signal));
  queue = job.catch(() => {});
  return job;
};

const run = async (text, voice, speed, signal) => {
  signal?.throwIfAborted();
  const tts = await load(voice);
  const started = performance.now();
  const runs = [];
  for (const piece of splitForModel(text, MAX_PIECE[state.device])) {
    signal?.throwIfAborted();
    if (hasWords(piece)) runs.push(await watched(() => tts.generate(piece, { voice, speed })));
  }
  const samples = joinRuns(runs);
  const rate = samples.length / SAMPLE_RATE / ((performance.now() - started) / 1000);
  if (Number.isFinite(rate) && rate > 0) {
    state.realtime = state.realtime === null ? rate : 0.7 * state.realtime + 0.3 * rate;
  }
  return encodeMp3(samples);
};

// One model run, watched for GPU errors and hangs. Either one is fatal.
const watched = async (generate) => {
  let audio;
  const work =
    state.device === 'webgpu'
      ? gpuErrorOf(async () => {
          audio = await generate();
        })
      : generate().then((result) => {
          audio = result;
          return null;
        });
  let timer;
  const hang = new Promise((resolve) => {
    timer = setTimeout(() => resolve('Kokoro stopped answering'), HANG_MS[state.device]);
  });
  const problem = await Promise.race([work, hang]).finally(() => clearTimeout(timer));
  if (problem) {
    handlers.fatal(problem);
    throw new Error(problem);
  }
  return audio.audio;
};

// One clip from the runs: silence trimmed at each cut and a short pause put in.
const joinRuns = (runs) => {
  const loud = (sample) => Math.abs(sample) > SILENCE_LEVEL;
  const parts = [];
  runs.forEach((samples, i) => {
    let from = 0;
    let to = samples.length;
    const first = samples.findIndex(loud);
    if (first >= 0) {
      if (i > 0) from = first;
      if (i < runs.length - 1) to = samples.findLastIndex(loud) + 1;
    }
    if (i > 0) parts.push(new Float32Array(JOIN_PAUSE_SAMPLES));
    parts.push(samples.subarray(from, to));
  });
  const samples = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    samples.set(part, at);
    at += part.length;
  }
  return samples;
};

export const encodeMp3 = (samples) => {
  if (!samples.length) return new ArrayBuffer(0);
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const encoder = new Mp3Encoder(1, SAMPLE_RATE, MP3_KBPS);
  const parts = [];
  for (let i = 0; i < pcm.length; i += MP3_BLOCK) {
    parts.push(encoder.encodeBuffer(pcm.subarray(i, i + MP3_BLOCK)));
  }
  parts.push(encoder.flush());
  const mp3 = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    mp3.set(part, offset);
    offset += part.length;
  }
  return mp3.buffer;
};
