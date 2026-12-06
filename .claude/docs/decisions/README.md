# Decision records

One file per decision that shapes the project: a library, a permission, a browser API, a
structural pattern. The goal is that whoever works on this next can see **why**, not only
**what**, and can tell whether the reason still holds.

## Format

`NNNN-short-slug.md`, numbered in order, never renumbered. Use `/decision` to write one.

```markdown
# NNNN. Title

- Status: proposed | accepted | superseded by NNNN | rejected
- Date: YYYY-MM-DD
- Decided by: name

## Context
What forces the decision. Constraints, who is affected.

## Options
Each option with its pros, cons, and **cost**: money, maintenance time, and what it does
to speed and privacy.

## Decision
What was chosen, in one or two sentences.

## Consequences
What becomes easier, what becomes harder, what we now have to keep doing.
When to revisit.
```

## Rules

- A decision is never edited after it is accepted, except to fix a typo or set its status
  to `superseded by NNNN`. Changing your mind is a new record.
- `proposed` records may be edited freely.
- Costs and browser facts are written with the date they were checked.

## Index

| #    | Title                                               | Status   |
| ---- | --------------------------------------------------- | -------- |
| 0001 | Manifest V2 with a persistent background page       | accepted |
| 0002 | Kokoro in the browser, fp32 on WebGPU               | accepted |
| 0003 | Vendored libraries, pinned by hash                  | accepted |
| 0004 | Audio saved per page, deleted when the page closes  | accepted |
| 0005 | Nothing is read before the user asks                | accepted |
| 0006 | claude-kit is optional                              | accepted |
| 0007 | Distribution                                        | proposed |
| 0008 | MIT licence, public from the start                  | accepted |
| 0009 | Tooling: Prettier, node --test, web-ext lint, CI    | accepted |
