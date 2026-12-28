# GPU throughput

- Status: proposed
- Branch: feat/gpu-throughput
- Started: not yet

## Goal

If the popup ever shows the voice made at less than about 1.5× real time on a desktop
GPU, reading waits between sentences. This is the list of things to try then, cheapest
first. Do nothing here without a measured number.

## Open questions

- Is a slow run the model itself, or shader compilation? ONNX Runtime's WebGPU backend
  compiles some kernels per input shape, so each new text length may compile new
  shaders. Look for runs that are slow the first time a length is seen and fast after.

## Steps

- [ ] 1. Log per-run time and token count in the background console; read a long page.
- [ ] 2. If compilation dominates: pad token ids to a few length buckets and warm each
      bucket at start. Check by ear that padding does not change the voice (the style
      vector is picked by length).
- [ ] 3. Try `fp16` on WebGPU if Firefox exposes `shader-f16`: half the download. Needs a
      listening test (Readest found quantized models broken on WebGPU).
- [ ] 4. Try a piece limit above 100 characters on Firefox (fewer runs), listening for
      gibberish.

## Verification

The popup's × and start time before and after, same text, same voice.

## Log

- 2026-12-06: Lars's Zen runs on the GPU; the gaps were silence, now trimmed.
- 2026-12-06: measured on an RTX 3060 in Zen (Firefox 160) WebGPU: 1.5-2.2x real time, and
  about 1.8 s to read a 27-character sentence. A second round of the same texts was no
  faster, so per-shape shader compilation is not the cost. Suspect per-run overhead:
  GPU-to-CPU readbacks (`mapAsync`) for ops ONNX Runtime runs on the CPU. Kokoro on this
  GPU should be many times faster than this. Worth doing.
