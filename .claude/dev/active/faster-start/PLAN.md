# Faster start

- Status: active
- Branch: feat/faster-start
- Started: 2026-12-06

## Goal

Less wait between "Read aloud" and the first sound, without generating anything before
the user asks (decision 0005). Lars: "still takes a bit before reading can start."

## Open questions

- How long does it take now? The popup shows the last start time; note it before and
  after on the same text.

## Steps

- [x] 1. Units of at most 100 characters (the GPU's piece limit), so the first sound
      waits on one model run instead of up to three. The cuts are where the engine already
      cut, so the voice sounds the same.
- [x] 2. Play fresh audio from the raw samples; encode and save the MP3 after it is
      scheduled, instead of encoding and decoding MP3 before the first sound.
- [x] 3. Open the AudioContext at browser start (suspended), not on the first read.
- [x] 4. Show "Last read started after N s" in the popup.
- [x] 5. Benchmark before and after (below).
- [ ] 6. Try it in Zen on the GPU: start time on a long first sentence before and after,
      no new gaps, saved audio still plays after a restart.

## Verification

- Node tests pass (`npm test`); syntax checked; comment lint clean.
- Benchmarked 2026-12-06: both branches' real `background.js` in a headless Zen 1.24.2b
  (Firefox 160) page with the `browser.*` APIs faked, WebGPU on an RTX 3060, sound muted.
  Time from the read request to the first sound being scheduled, five paragraphs, two
  rounds each (seconds):

  | First sentence | main (before) | feat/faster-start (after) |
  | -------------- | ------------- | ------------------------- |
  | 27 chars       | 2.0           | 1.9                       |
  | 131 chars      | 4.7           | 2.3                       |
  | 171 chars      | 5.3           | 2.3                       |
  | 189 chars      | 5.7           | 2.7                       |
  | 255 chars      | 7.0           | 2.7                       |
  | **median**     | **5.3**       | **2.4**                   |

- Not yet tried by hand in the installed extension.

## Log

- 2026-12-06: speculative generation on selection ruled out by Lars (decision 0005).
- 2026-12-06: even a 27-character sentence takes about 1.8 s; generation runs at only
  1.5-2.2x real time. That floor is the GPU path, not this change: see gpu-throughput.
