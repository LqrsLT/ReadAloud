# 0001. Manifest V2 with a persistent background page

- Status: accepted
- Date: 2026-12-06
- Decided by: Claude, as the default when building. Lars: supersede if you disagree.

## Context

The model takes seconds to load into the GPU and about a gigabyte of memory. Reading must
start in about a second (product.md). Whatever holds the model must stay alive between
reads. Only Firefox (and its forks, like Zen) is targeted.

## Options

1. **Manifest V3.** The current standard. In Firefox its background is an event page that
   is unloaded after about 30 s idle, taking the model with it. Every read after a pause
   would reload the model. Keeping it alive needs tricks that Firefox may break.
2. **Manifest V2, persistent background page.** Firefox still supports MV2 and has said
   it will keep doing so. The page lives as long as the browser, so the model stays
   loaded and warm. It is a normal document: it can play audio and use WebGPU directly.
3. **MV3 with the model in a pinned tab or popup window.** Visible to the user, easy to
   close by accident.

## Decision

Option 2.

## Consequences

- The model is loaded once per browser start and stays in memory (and GPU memory) the
  whole session. That is the price of a fast first read.
- If Mozilla ever ends MV2, the move is to MV3 with an extension page kept open. Revisit
  then.
- Chrome is out of scope; its MV3 has no persistent background at all.
