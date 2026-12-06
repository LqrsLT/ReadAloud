// Fetches the libraries the extension runs on into vendor/, each pinned by its SHA-256.
// Why these exact builds: .claude/docs/decisions/0003-vendored-libraries.md.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CDN = 'https://cdn.jsdelivr.net/npm/';
const FILES = [
  {
    to: 'kokoro/kokoro.web.js',
    from: 'kokoro-js@1.2.1/dist/kokoro.web.js',
    sha256: '6067712fe4c43cdb36c762f860a5ab8d96ea1d9c8882466438eb9f3d0d20be8f',
  },
  {
    to: 'kokoro/ort-wasm-simd-threaded.jsep.mjs',
    from: '@huggingface/transformers@3.5.1/dist/ort-wasm-simd-threaded.jsep.mjs',
    sha256: '08fb86ec433c78bfb032c5d84a68b8e8e5a8d81268fa39e24314179a5767a5b9',
  },
  {
    to: 'kokoro/ort-wasm-simd-threaded.jsep.wasm',
    from: '@huggingface/transformers@3.5.1/dist/ort-wasm-simd-threaded.jsep.wasm',
    sha256: 'c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39',
  },
  {
    to: 'lamejs/lamejs.js',
    from: '@breezystack/lamejs@1.2.7/dist/lamejs.js',
    sha256: '1c5f944911ccf2f6e29ab36c2e568363210ab16f50c0d76077060f40ecf91d28',
  },
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'vendor');
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

for (const file of FILES) {
  const path = join(root, file.to);
  const existing = await readFile(path).catch(() => null);
  if (existing && sha256(existing) === file.sha256) {
    console.log(`${file.to}: in place`);
    continue;
  }
  const response = await fetch(CDN + file.from);
  if (!response.ok) throw new Error(`${file.to}: download failed (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  const actual = sha256(data);
  if (actual !== file.sha256) throw new Error(`${file.to}: checksum ${actual}, expected ${file.sha256}`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
  console.log(`${file.to}: downloaded (${data.length} bytes)`);
}
