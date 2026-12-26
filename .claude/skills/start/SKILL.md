---
name: start
description: Start a work session on the Franchise Foundry website or portal. Use when Harry or Ben types /start, or asks where we left off, what's next or what's waiting on them.
---

1. Read the roadmap database (artifact slug `6a61a8c1-2603-4e51-8f22-24849448ed6b`) with the
   claude-artifacts `db_list` and `db_query` tools: `meta`, `features`, and `steps` where `done` is false.
   Load the tools with ToolSearch if needed. If you can't reach it, say so and carry on from git.
2. Check open pull requests and what has merged to `main` since the "Where we left off" note was
   updated. If the note is behind, trust git and say so.
3. Reply in under 15 lines:
   - **Where we are:** two sentences.
   - **Unfinished:** open pull requests, each with a link and what it needs.
   - **Waiting on you:** the three that unblock the most, not the whole list.
   - **I'd do next:** one job, small enough to finish in this session, and why.
4. If they already named a job, skip the recommendation and start on it.

This only reads. Don't change anything until a job is agreed.
