# dev/: work notes lifecycle

One subfolder per feature, idea, or investigation. A folder moves through the stages; it
is never copied.

```
proposed/  →  active/  →  done/                     →  closed/
 (idea)       (building)   (merged to development)      (released on main, or abandoned)
```

- **`proposed/<slug>/`**: scoped but not started. Park an idea here without losing the
  thinking.
- **`active/<slug>/`**: in progress on `feat/<slug>`. `PLAN.md` is the source of truth,
  not chat.
- **`done/<slug>/`**: merged into `development`, installed and tried in the browser.
  Lasting knowledge already promoted into `.claude/docs/`.
- **`closed/<slug>/`**: either **released** (on `main`, tagged) or **abandoned** (say so
  at the top and keep the analysis).

```bash
git mv .claude/dev/proposed/<slug> .claude/dev/active/<slug>
git mv .claude/dev/active/<slug>   .claude/dev/done/<slug>
git mv .claude/dev/done/<slug>     .claude/dev/closed/<slug>
```

Branch names map to slugs: `feat/<slug>` ↔ `.claude/dev/active/<slug>`.

## PLAN.md template

```markdown
# <Title>

- Status: active
- Branch: feat/<slug>
- Started: YYYY-MM-DD

## Goal
One paragraph. What the user gets.

## Open questions
Things that must be answered before or during the work.

## Steps
- [ ] 1. ...
- [ ] 2. ...

## Verification
What was checked where: node tests, in the browser, on the GPU. The popup's numbers
(speed ×, start time) before and after, for anything on the read path.

## Log
- YYYY-MM-DD: decision or finding, one line each.
```

## When to skip all this

One-shot fixes and anything fully explained by the commit. Commit and move on.
