# Known issues and browser quirks

## Installing

- **Zen refuses unsigned add-ons by default.** Its toolkit default for
  `xpinstall.signatures.required` is false, but Zen's browser prefs set it back to true.
  The build does not force signing (`MOZ_REQUIRE_SIGNING: false`), so setting the pref to
  false in about:config works. Checked on Zen 1.24.2b (Firefox 160), 2026-12-06.
- **Regular Firefox release ignores that pref.** There the extension must be signed
  (decision 0007).
- **A temporary add-on (about:debugging) loses its storage** when the browser closes: the
  model downloads again and the saved audio is gone. Use a real install to test anything
  that spans a restart.

## WebGPU

- Confirmed working on Lars's Zen with `dom.webgpu.enabled = true` (popup: "GPU").
- If the popup says "CPU (slow)", its message names the reason: WebGPU off, no adapter
  (GPU blocklisted, see about:support), or WebGPU failing to load the model.
- Text past about 100 characters in one model run comes out as gibberish on the GPU. Seen
  in Chromium in the Readest fork; the limit is kept for Firefox without retesting.

## Reading

- Changing the speed changes every saved clip's key: text already saved at another
  speed is read again.
- Splitting is English-only (`Intl.Segmenter('en')`), and so are the voices.
- On pages extensions may not script (about: pages, addons.mozilla.org), only the context
  menu works, and line breaks in its selection text are lost.
- The startup cleanup assumes the session restores its tabs within 60 s. A slower restore
  would delete the audio of tabs that were still coming back.
