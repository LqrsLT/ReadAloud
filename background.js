// Reads the selection aloud, unit by unit, and keeps the audio per page.
// How it fits together: .claude/docs/architecture.md.

import * as engine from './engine.js';
import * as store from './store.js';
import { toUnits } from './text.js';
import { DEFAULT_VOICE, VOICES } from './voices.js';

// A closed page's audio waits this long, so Ctrl+Shift+T or a reload still finds it.
const FORGET_AFTER_MS = 30_000;
// After a browser start, give the session time to restore its tabs before cleaning up.
const STARTUP_CLEANUP_MS = 60_000;
// Audio is scheduled at most this far ahead of what is playing.
const SCHEDULE_AHEAD_S = 10;
const START_LEAD_S = 0.05;
// Silent clip ends are trimmed to this, and a set pause goes in their place.
const KEEP_EDGE_S = 0.02;
const PAUSE_S = { sentence: 0.28, clause: 0.12, line: 0.4 };
const POLL_MS = 250;

const settings = { voice: DEFAULT_VOICE, speed: 1 };
const settingsLoaded = browser.storage.local.get(settings).then((saved) => Object.assign(settings, saved));
browser.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const [key, { newValue }] of Object.entries(changes)) {
    if (key in settings && newValue !== undefined) settings[key] = newValue;
  }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- The model ------------------------------------------------------------

let lastBadge = null;
const badge = (text) => {
  if (text === lastBadge) return;
  lastBadge = text;
  browser.browserAction.setBadgeText({ text });
};

engine.setHandlers({
  progress: (fraction) => badge(fraction < 1 ? `${Math.floor(fraction * 100)}%` : ''),
  // The GPU broke or hung: only a fresh start helps. What was read so far is saved.
  fatal: async (reason) => {
    console.error(`[kokoro] ${reason}; restarting the extension`);
    stop();
    await browser.storage.local.set({ lastRestart: { at: Date.now(), reason } });
    browser.runtime.reload();
  },
});

browser.browserAction.setBadgeBackgroundColor({ color: '#6d4aff' });
// Load at browser start, so the first read does not wait for it.
settingsLoaded.then(() => engine.load(settings.voice)).catch((err) => console.error('[kokoro]', err));

// Opened now and paused, so the first read does not wait for the sound device.
const audio = new AudioContext();
audio.suspend();

// ---- Pages and their audio ------------------------------------------------

const pageOf = (url) => {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return parsed.href;
  } catch {
    return null;
  }
};

const tabPages = new Map();
const forgetTimers = new Map();
const isOpen = (page) => [...tabPages.values()].includes(page);

const forgetLater = (page) => {
  if (!page || isOpen(page)) return;
  clearTimeout(forgetTimers.get(page));
  forgetTimers.set(
    page,
    setTimeout(() => {
      forgetTimers.delete(page);
      if (!isOpen(page)) store.forget(page).catch((err) => console.error('[kokoro]', err));
    }, FORGET_AFTER_MS),
  );
};

const onTabUrl = (tabId, url) => {
  const page = pageOf(url);
  const before = tabPages.get(tabId);
  if (page === before) return;
  tabPages.set(tabId, page);
  if (before !== undefined && session?.tabId === tabId) stop();
  forgetLater(before);
};

browser.tabs.onCreated.addListener((tab) => tab.url && onTabUrl(tab.id, tab.url));
browser.tabs.onUpdated.addListener((tabId, change) => change.url && onTabUrl(tabId, change.url), {
  properties: ['url'],
});
browser.tabs.onRemoved.addListener((tabId, { isWindowClosing }) => {
  const page = tabPages.get(tabId);
  tabPages.delete(tabId);
  if (session?.tabId === tabId) stop();
  // A closing window may be the browser quitting with tabs to restore: keep their audio.
  if (!isWindowClosing) forgetLater(page);
});

browser.tabs.query({}).then((tabs) => {
  for (const tab of tabs) if (tab.url && !tabPages.has(tab.id)) tabPages.set(tab.id, pageOf(tab.url));
});

setTimeout(async () => {
  try {
    for (const page of await store.pages()) if (!isOpen(page)) await store.forget(page);
  } catch (err) {
    console.error('[kokoro] cleanup failed', err);
  }
}, STARTUP_CLEANUP_MS);

// ---- Reading --------------------------------------------------------------

let session = null;
// Seconds from the request to the first sound, for the popup.
let lastStartS = null;

const clipKey = (s, text) => `${s.voice}|${s.speed}|${text}`;

// What ends a unit: a sentence, a cut inside one, or a line without punctuation (a heading).
const pauseAfter = (text) => {
  if (/[.!?…]["'”’)\]]*$/u.test(text)) return PAUSE_S.sentence;
  if (/[,;:—–-]$/u.test(text)) return PAUSE_S.clause;
  return PAUSE_S.line;
};

// The part of a clip that has sound in it, in seconds.
const speechSpan = (buffer) => {
  const data = buffer.getChannelData(0);
  const loud = (sample) => Math.abs(sample) > engine.SILENCE_LEVEL;
  const first = data.findIndex(loud);
  if (first < 0) return null;
  const last = data.findLastIndex(loud);
  const keep = Math.round(KEEP_EDGE_S * buffer.sampleRate);
  const from = Math.max(0, first - keep);
  const to = Math.min(data.length, last + 1 + keep);
  return { offset: from / buffer.sampleRate, duration: (to - from) / buffer.sampleRate };
};

const read = async (tab, text, requestedAt = performance.now()) => {
  stop();
  stopPreview();
  await settingsLoaded;
  const units = toUnits(text);
  if (!units.length) return false;
  const s = {
    tabId: tab.id,
    page: pageOf(tab.url) ?? 'unknown',
    units,
    voice: settings.voice,
    speed: settings.speed,
    requestedAt,
    abort: new AbortController(),
    clips: units.map(() => Promise.withResolvers()),
    sources: new Set(),
    starts: [], // [unit index, start time] of what is scheduled
    error: null,
  };
  session = s;
  updateMenus();
  produce(s);
  play(s).catch((err) => {
    console.error('[kokoro] playback failed', err);
    if (session === s) stop();
  });
  return true;
};

const save = (page, key, samples) =>
  store.put(page, key, engine.encodeMp3(samples)).catch((err) => console.error('[kokoro] not saved', err));

// Reads every unit in order, from the page's saved audio when it is there.
const produce = async (s) => {
  const { signal } = s.abort;
  for (const [i, text] of s.units.entries()) {
    if (signal.aborted) return;
    const key = clipKey(s, text);
    try {
      const mp3 = await store.get(s.page, key);
      if (mp3) {
        s.clips[i].resolve({ mp3 });
        continue;
      }
      const samples = await engine.speak(text, { voice: s.voice, speed: s.speed, signal });
      if (signal.aborted) return;
      s.clips[i].resolve({ samples });
      // Played from the samples first; the MP3 is made and saved once that is under way.
      if (samples.length) setTimeout(() => save(s.page, key, samples));
    } catch (err) {
      if (signal.aborted) return;
      console.error(`[kokoro] could not read "${text}"`, err);
      s.error = String(err?.message ?? err);
      s.clips[i].resolve(null);
    }
  }
};

const toBuffer = async (clip) => {
  if (clip.mp3) return audio.decodeAudioData(clip.mp3.slice(0));
  const buffer = audio.createBuffer(1, clip.samples.length, engine.SAMPLE_RATE);
  buffer.copyToChannel(clip.samples, 0);
  return buffer;
};

const hasSound = (clip) => clip && (clip.mp3?.byteLength || clip.samples?.length);

// Plays the units back to back, each as soon as it is read.
const play = async (s) => {
  if (audio.state === 'suspended') await audio.resume();
  const { signal } = s.abort;
  let nextAt = 0;
  for (const [i, { promise }] of s.clips.entries()) {
    const clip = await promise;
    if (signal.aborted) return;
    if (!hasSound(clip)) continue;
    const buffer = await toBuffer(clip);
    const span = speechSpan(buffer);
    if (!span) continue;
    while (nextAt - audio.currentTime > SCHEDULE_AHEAD_S) {
      await sleep(POLL_MS);
      if (signal.aborted) return;
    }
    if (signal.aborted) return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    const at = Math.max(nextAt, audio.currentTime + START_LEAD_S);
    source.start(at, span.offset, span.duration);
    if (!s.starts.length) lastStartS = (performance.now() - s.requestedAt) / 1000 + (at - audio.currentTime);
    s.sources.add(source);
    source.onended = () => s.sources.delete(source);
    s.starts.push([i, at]);
    nextAt = at + span.duration + pauseAfter(s.units[i]) / s.speed;
  }
  while (audio.currentTime < nextAt) {
    await sleep(POLL_MS);
    if (signal.aborted) return;
  }
  if (session === s) {
    session = null;
    audio.suspend();
    updateMenus();
  }
};

const stop = () => {
  const s = session;
  if (!s) return;
  session = null;
  s.abort.abort();
  for (const source of s.sources) source.stop();
  for (const clip of s.clips) clip.resolve(null);
  audio.suspend();
  updateMenus();
};

const togglePause = async () => {
  if (!session) return;
  if (audio.state === 'running') await audio.suspend();
  else await audio.resume();
  updateMenus();
};

// The unit playing now (or next, between units).
const playingIndex = (s) => {
  let index = 0;
  for (const [i, at] of s.starts) if (at <= audio.currentTime) index = i;
  return index;
};

// ---- Voice previews (the popup's play buttons) -----------------------------

// Kept while the browser runs: each voice is read once per speed.
const previews = new Map();
let previewPlayer = null;

const preview = async (voice) => {
  await settingsLoaded;
  const key = `${voice}|${settings.speed}`;
  let mp3 = previews.get(key);
  if (!mp3) {
    const name = VOICES.find((v) => v.key === voice)?.name ?? 'Kokoro';
    const text = `Hi, I'm ${name}. This is how I sound when I read a page to you.`;
    mp3 = engine.encodeMp3(await engine.speak(text, { voice, speed: settings.speed }));
    previews.set(key, mp3);
  }
  // A preview over a reading would be two voices at once: pause the reading.
  if (session && audio.state === 'running') {
    await audio.suspend();
    updateMenus();
  }
  stopPreview();
  const url = URL.createObjectURL(new Blob([mp3], { type: 'audio/mpeg' }));
  previewPlayer = new Audio(url);
  previewPlayer.onended = () => URL.revokeObjectURL(url);
  await previewPlayer.play();
};

const stopPreview = () => {
  previewPlayer?.pause();
  previewPlayer = null;
};

// ---- Getting the selection ------------------------------------------------

const selectionIn = async (tabId, frameId) => {
  const tries = frameId === undefined ? [{ frameId: 0 }, { allFrames: true }] : [{ frameId }];
  for (const where of tries) {
    try {
      const results = await browser.tabs.executeScript(tabId, { file: '/get-selection.js', ...where });
      const found = results.find((text) => typeof text === 'string' && text.trim());
      if (found) return found;
    } catch {
      // A page extensions may not touch (about:, the add-ons site).
    }
  }
  return '';
};

const activeTab = async () => (await browser.tabs.query({ active: true, currentWindow: true }))[0];

// ---- Menus, shortcuts and the popup ---------------------------------------

browser.menus.removeAll().then(() => {
  browser.menus.create({ id: 'read', title: 'Read aloud', contexts: ['selection'] });
  browser.menus.create({ id: 'pause', title: 'Pause reading', contexts: ['all'], visible: false });
  browser.menus.create({ id: 'stop', title: 'Stop reading', contexts: ['all'], visible: false });
});

const updateMenus = () => {
  const paused = audio.state === 'suspended';
  browser.menus.update('pause', { visible: !!session, title: paused ? 'Resume reading' : 'Pause reading' });
  browser.menus.update('stop', { visible: !!session });
};

browser.menus.onClicked.addListener(async (info, tab) => {
  const requestedAt = performance.now();
  if (info.menuItemId === 'read') {
    const text = (await selectionIn(tab.id, info.frameId)) || info.selectionText || '';
    read(tab, text, requestedAt);
  } else if (info.menuItemId === 'pause') {
    togglePause();
  } else if (info.menuItemId === 'stop') {
    stop();
  }
});

browser.commands.onCommand.addListener(async (command, tab) => {
  const requestedAt = performance.now();
  tab ??= await activeTab();
  if (command === 'stop-reading') return stop();
  if (command !== 'read-selection' || !tab) return;
  const text = await selectionIn(tab.id);
  if (text.trim()) read(tab, text, requestedAt);
  else togglePause();
});

browser.runtime.onMessage.addListener(async (msg) => {
  switch (msg.type) {
    case 'status': {
      const page = msg.url ? pageOf(msg.url) : null;
      const { lastRestart } = await browser.storage.local.get('lastRestart');
      return {
        model: { ...engine.state },
        reading: session && {
          paused: audio.state === 'suspended',
          at: playingIndex(session) + 1,
          total: session.units.length,
          error: session.error,
        },
        lastStart: lastStartS,
        saved: page ? await store.count(page) : 0,
        lastRestart: lastRestart ?? null,
      };
    }
    case 'read': {
      const requestedAt = performance.now();
      const tab = await activeTab();
      if (!tab) return { ok: false };
      return { ok: await read(tab, await selectionIn(tab.id), requestedAt) };
    }
    case 'pause':
      return togglePause();
    case 'stop':
      return stop();
    case 'preview':
      try {
        await preview(msg.voice);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: String(err?.message ?? err) };
      }
    case 'stop-preview':
      return stopPreview();
    case 'forget-page': {
      const page = msg.url ? pageOf(msg.url) : null;
      if (page) await store.forget(page);
      return;
    }
  }
});
