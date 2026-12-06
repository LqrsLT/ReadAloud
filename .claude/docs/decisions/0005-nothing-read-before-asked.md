# 0005. Nothing is read before the user asks

- Status: accepted
- Date: 2026-12-06
- Decided by: Lars

## Context

Starting to read takes at least one model run. The obvious way to hide that is to start
generating as soon as text is selected, before the user clicks Read. Lars: "I also don't
want to download text before the user wants that."

## Options

1. **Speculative generation on selection.** Near-instant start, but it needs a content
   script on every page watching selections, it spends GPU work on every selection, and
   it processes text the user never asked to have read.
2. **Generate only on request; make the first sound cheap.** Keep the model warm, keep
   the first unit to a single short model run, play it straight from memory, and keep
   the audio output open.

## Decision

Option 2. No text is processed before the user asks for it to be read.

## Consequences

- The start time is bounded by one model run plus overhead. The popup shows the last
  start time so it can be measured.
- No content script on every page (security.md S3).
- Warm-up runs on fixed text ("Ready.") are allowed: they read nothing of the user's.
