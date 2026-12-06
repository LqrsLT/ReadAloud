# 0002. Kokoro in the browser, fp32 on WebGPU

- Status: accepted
- Date: 2026-12-06
- Decided by: Lars (WebGPU, Kokoro); precision and fallback carried over from the Readest fork

## Context

The voice must be Kokoro, must be fast, and must not need anything installed besides the
extension. The same setup already works well in Lars's Readest fork (`../Read`,
`kokoroLocal.ts`).

## Options

1. **A local server (kokoro-fastapi, Python) reached through native messaging.** Fastest
   on a GPU, but a second install, a Python stack to maintain, and a native-messaging
   manifest. Ruled out: "it will just have to run".
2. **kokoro-js in the extension, on WebGPU.** Runs in the browser through ONNX Runtime
   Web. One download of the model, then nothing else to maintain.
3. **kokoro-js on the CPU (WASM).** Works everywhere, but single-threaded in an extension
   (no cross-origin isolation, so no threads): too slow to read without gaps.

Precision on WebGPU: `fp32` (325 MB). Readest found the smaller quantized models give poor
or broken output on WebGPU, and fp32 reads cleanly.

## Decision

Option 2, fp32. If WebGPU is missing or fails, the same fp32 model runs on the CPU (no
second download), and the popup says so and why.

## Consequences

- First start downloads 325 MB from huggingface.co (cached after that).
- Text is fed to the GPU in pieces of at most 100 characters: longer input reads as
  gibberish there (seen in Readest).
- GPU failures need a watchdog and a restart (architecture.md).
- Revisit if Firefox WebGPU gets fast fp16 (`shader-f16`): half the download and maybe
  faster. Needs a listening test first.
