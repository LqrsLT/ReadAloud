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
- [ ] 5. Try it in Zen on the GPU: start time on a long first sentence before and after,
      no new gaps, saved audio still plays after a restart.

## Verification

- Node tests pass (`npm test`); syntax checked; comment lint clean.
- Not yet tried in the browser.

## Log

- 2026-12-06: speculative generation on selection ruled out by Lars (decision 0005).
