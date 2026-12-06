---
description: Write a new decision record in .claude/docs/decisions/
argument-hint: <short title of the decision>
---

Write a decision record for: $ARGUMENTS

1. Read `.claude/docs/decisions/README.md` for the format, and list the existing records
   to pick the next number.
2. If the options or the reason are not clear from the conversation, ask the user with
   AskUserQuestion, one question at a time. Do not invent a reason.
3. For each option write the pros, the cons, and the **cost**: money, maintenance time,
   and what it does to speed (start time, gaps) and privacy. Date any price or browser
   fact.
4. Status is `proposed` unless the user has already decided; then `accepted`, with their
   name under "Decided by".
5. Add the record to the index table in `decisions/README.md`.
6. If it supersedes an older record, set that one's status to `superseded by NNNN` and
   change nothing else in it.
7. Commit: `docs: record decision NNNN <slug>`.
