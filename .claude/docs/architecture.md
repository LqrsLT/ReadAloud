# Architecture

Everything runs in the extension's **persistent background page** (decision 0001): the
model, the audio, and all state. The popup is a view on that state.

```
page ──(executeScript: get-selection.js)──▶ background.js ──▶ text.js   (text → units)
                                              │   ▲
                                              │   └── store.js           (saved audio, IndexedDB)
                                              ├────▶ engine.js           (Kokoro on WebGPU)
                                              └────▶ AudioContext        (playback)
popup.js ──(runtime messages: status, read, pause, stop, preview, forget-page)──▶ background.js
```

## The model (engine.js)

- `kokoro-js` 1.2.1 (`vendor/kokoro/kokoro.web.js`), model
  `onnx-community/Kokoro-82M-v1.0-ONNX`, **fp32 on WebGPU** (decision 0002).
- Loaded when the browser starts, then run once on "Ready." so the GPU shaders are
  compiled before the first real sentence. The badge shows the download % the first time.
- The model files (about 325 MB) are cached by transformers.js in the extension's Cache
  API storage (`transformers-cache`), the voices in `kokoro-voices`.
- No WebGPU adapter, or WebGPU fails to load: the same fp32 model on the CPU (WASM). The
  popup says so and why.
- One request at a time (a promise queue): the model is not re-entrant.

### The GPU watchdog

Carried over from the Readest fork (`readest/apps/readest-app`), where these failures were
seen. ONNX Runtime keeps its GPU device private and logs only validation errors, while a
broken device's runs still resolve, with garbage audio. So:

- `GPUAdapter.prototype.requestDevice` is wrapped to keep a handle on ORT's device and
  watch `device.lost`.
- Each model run is wrapped in error scopes (`validation`, `out-of-memory`, `internal`).
- A run silent for 60 s (10 min on the CPU) counts as hung.
- Any of these is fatal: the background stops reading, stores `lastRestart`, and calls
  `browser.runtime.reload()`. The popup shows the reason for 10 minutes. What was saved
  stays saved, so reading the same text again continues from there.

## The read path

1. **Trigger.** Context menu, shortcut, or popup button. The background reads the
   selection with `tabs.executeScript(get-selection.js)`: the top frame first, then all
   frames. A selection inside a text field is read from the field. On pages extensions may
   not touch, the context menu's `selectionText` is the fallback (its line breaks are
   lost).
2. **Units** (`text.toUnits`). The adapter imports the tracked shared Voice modules from
   `shared/voice/`. Voice narrates Markdown code before the existing cleanup and splitting.
   Ordinary prose follows the same rules as before: NFKC, invisible characters removed, hard-wrapped lines
   joined (a line that continues in lowercase), split into lines, then sentences with
   `Intl.Segmenter`. A sentence over 100 characters is cut at clauses (`, ; : — ) (`),
   then between words: 100 is the most the GPU reads cleanly at once, so every unit is a
   single model run and plays as soon as that run is done.
3. **Producing** (`produce`). For each unit, in order: the saved MP3 for
   `[page, voice|speed|text]`, or `engine.speak`. Fresh audio goes to playback as raw
   samples straight away; the MP3 is encoded and saved after that, off the path to the
   first sound. It runs ahead of playback without limit, so everything selected ends up
   saved.
4. **Speaking** (`engine.speak`). Returns 24 kHz samples. On the GPU a unit is one run.
   On the CPU, and for longer text such as voice previews, the text is cut into pieces
   (100 characters on the GPU, 300 on the CPU) whose runs are joined with the silence at
   each cut trimmed and a 0.15 s pause put in. Saved audio is 48 kbps mono MP3 (lamejs).
5. **Playing** (`play`). Fresh samples become an AudioBuffer directly; saved MP3 is
   decoded. Each clip's silent ends (Kokoro's own plus the MP3 padding) are trimmed to
   20 ms. Clips are scheduled back to back on one
   AudioContext, with a set pause after each: 0.28 s after a sentence, 0.12 s at a cut
   inside one, 0.4 s after a line without punctuation (a heading), all divided by the
   speed. Scheduling stays at most 10 s ahead of what is playing.
6. **Pause** suspends the AudioContext (generation goes on). **Stop** aborts the
   session: queued requests reject, scheduled sources stop.

The AudioContext is opened when the browser starts and kept suspended, so the first read
does not wait for the sound device. It is suspended again when reading ends or stops.

## Saved audio and page lifecycle (decision 0004)

- `store.js`: one IndexedDB object store, key `[page, key]`, where `page` is the URL
  without `#hash` and `key` is `voice|speed|text`. A page's clips are one key range.
- The background tracks `tabId → page`. When a tab moves to another URL or is closed
  (not as part of a closing window), its old page is forgotten **30 s later** unless a tab
  has it open again: this keeps Ctrl+Shift+T and reloads working.
- A closing window may be the browser quitting with tabs to restore, so its tabs' audio is
  kept. **60 s after browser start**, the audio of every page that is not open in a tab is
  deleted.
- Reading stops when its tab closes or navigates away.

## Voice previews

The popup's ▶ reads a short line in that voice. The MP3 is kept in memory per
`voice|speed` until the browser closes, and played with an `Audio` element, so it does not
mix with a reading's AudioContext. A preview pauses a reading that is playing.

## The popup

Polls `status` every 400 ms: model phase and download %, device, generation speed (×
real time, an average over recent units), reading position, saved sentences for the
active tab's page, and how long the last read took from the request to the first sound. Settings (voice, speed) are in `storage.local`; the background follows
`storage.onChanged`, and a new setting applies from the next read.
