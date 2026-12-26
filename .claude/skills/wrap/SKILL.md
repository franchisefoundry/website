---
name: wrap
description: Finish a Franchise Foundry work session cleanly. Use when Harry or Ben types /wrap, or says they're done, wrapping up or stopping for the day.
---

1. Run the checks in `CLAUDE.md` for whatever changed. Report failures as they are.
2. Commit and push the branch. Don't merge unless they said to in this session.
3. Update the roadmap database (artifact slug `6a61a8c1-2603-4e51-8f22-24849448ed6b`): tick only
   steps that are really finished, add any new ones with an owner, and rewrite `meta/resume` with
   today's date in under 120 words. Read each document first and pass its version when writing.
4. If they gave the same feedback twice, suggest one line to add to `CLAUDE.md`.
5. Reply in under 10 lines: what's done, what's live and what isn't, what you didn't check, the one
   thing they need to do, and a ready-to-paste first message for the next session.
