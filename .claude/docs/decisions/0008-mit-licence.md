# 0008. MIT licence, public from the start

- Status: accepted
- Date: 2026-12-06
- Decided by: Lars

## Context

Lars wants the repo open from the start, and a licence that says "free, just give me
credit". Code without a licence is all rights reserved, even in a public repo.

## Options

1. **MIT.** Anyone may use, change and share it, also commercially, as long as the
   copyright notice stays. That notice is the credit. Short and widely understood.
2. **Apache-2.0.** The same freedom plus an explicit patent grant and a NOTICE file.
   More text for no gain here.
3. **GPL-3.0.** Forces changed copies to stay open. More than "give me credit".

The bundled libraries allow any of these: kokoro-js Apache-2.0, ONNX Runtime MIT, lamejs
LGPL-3.0 (shipped unmodified as its own file). The Kokoro code adapted from the Readest
fork was written by Lars in that fork, not taken from upstream Readest (AGPL), so it can
be licensed freely.

## Decision

MIT, `Copyright (c) 2026 Lars Tokkie`.

## Consequences

- The licence covers this repo's code only. Third-party files keep their own licences,
  listed in the README. The Kokoro model weights (Apache-2.0) are downloaded at run time,
  not distributed.
- Everything in the repo is public, `.claude/` included: no private hostnames, emails, or
  keys in it. Commits use the GitHub no-reply email.
