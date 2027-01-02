---
name: git-commit-and-push
description: >-
  Provide ready-to-run Git commit and push commands/scripts to the user after
  completing verified changes on EduScholar Revise. Use this skill every time
  system changes are finished so the user can commit and push manually.
---

# Provide Commit and Push Commands After Changes

Use this workflow at the end of every task where files in EduScholar Revise were created, edited, or deleted. **The user runs commit and push themselves—do NOT run `git commit` or `git push` automatically unless explicitly requested.**

## Workflow

1. **Verify changes first**:
   - Confirm modified code builds or passes checks cleanly (e.g., `npm --prefix frontend run build`) before giving commit commands.
2. **Inspect changed files**:
   - Run `git status --short` to review modified/untracked files and verify no `.env`, secret keys, or unintended temporary files are tracked.
3. **Provide the user with ready-to-run commands**:
   - Always include at the end of your reply:
     - **Option A (Script one-liner)** using [commit-and-push.ps1](../../scripts/commit-and-push.ps1):
       ```powershell
       .\scripts\commit-and-push.ps1 -Message "<type>(<scope>): <tailored summary of this change>"
       ```
     - **Option B (Direct Git commands)** in PowerShell:
       ```powershell
       git add -A
       git status --short
       git commit -m "<type>(<scope>): <tailored summary of this change>"
       git push origin <current-branch>
       ```
4. **Tailor the commit message**:
   - Write a clear, concise conventional commit message describing the exact changes made in that turn.
