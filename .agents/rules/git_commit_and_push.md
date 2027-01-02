# Rule: Provide Commit and Push Commands After Every System Change

## Overview
Whenever code, UI, configuration, or documentation changes are completed in EduScholar Revise, the user handles running `git commit` and `git push` themselves. The agent MUST always provide the ready-to-run commit and push script/commands tailored to that change.

## Directives

1. **Do Not Auto-Commit or Auto-Push**:
   - Never run `git commit` or `git push` automatically unless the user explicitly tells you to execute it for them.
2. **Always Provide Ready-to-Run Commands in the Final Reply**:
   - After every task that modifies files on the system, include a **Commit & Push** section at the end of your response with:
     - The `.\scripts\commit-and-push.ps1 -Message "..."` command, AND/OR
     - The direct PowerShell `git add`, `git commit -m "..."`, and `git push` commands with a clear, tailored commit message for the changes just made.
3. **Verify Before Giving Commands**:
   - Run relevant build/lint checks first and verify via `git status --short` that no `.env` or secret files will be committed.
