<#
.SYNOPSIS
    Stages, validates, commits, and pushes changes for EduScholar Revise.

.DESCRIPTION
    Checks for modified/untracked files, runs optional frontend build verification,
    blocks accidental staging of .env or key files, commits with a clear message,
    and pushes to the remote branch.

.EXAMPLE
    .\scripts\commit-and-push.ps1 -Message "feat(landing): align hero UI with GovServe Citizen"
    .\scripts\commit-and-push.ps1 -Message "fix: update styles" -VerifyFrontend
    .\scripts\commit-and-push.ps1 -DryRun
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Message,

    [string]$Remote = "origin",

    [string]$Branch,

    [switch]$VerifyFrontend,

    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

# Verify we are inside a Git repository
git rev-parse --is-inside-work-tree *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Error "Not inside a Git repository: $RepoRoot"
    exit 1
}

if (-not $Branch) {
    $Branch = (git rev-parse --abbrev-ref HEAD).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $Branch -or $Branch -eq "HEAD") {
        Write-Error "Could not determine current branch. Pass -Branch explicitly."
        exit 1
    }
}

$Pending = git status --porcelain
if (-not $Pending) {
    Write-Host "No changes to commit on branch '$Branch'." -ForegroundColor Yellow
    exit 0
}

if ($VerifyFrontend) {
    Write-Host "Running frontend build verification..." -ForegroundColor Cyan
    npm --prefix "$RepoRoot\frontend" run build
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Frontend build failed. Aborting commit and push."
        exit 1
    }
}

if (-not $Message -or -not $Message.Trim()) {
    $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    $Message = "chore: update system changes ($Timestamp)"
}

Write-Host "Staging changes..." -ForegroundColor Cyan
git add -A
if ($LASTEXITCODE -ne 0) {
    Write-Error "git add failed."
    exit 1
}

# Safety guard against accidentally committing environment or key files
$StagedFiles = git diff --cached --name-only
$BlockedPattern = '(^|/)\.env(\.|$)|\.pem$|\.key$|service-account.*\.json$'
$BlockedMatches = $StagedFiles | Where-Object { $_ -match $BlockedPattern }

if ($BlockedMatches) {
    Write-Host "Blocked sensitive files detected in staging area:" -ForegroundColor Red
    $BlockedMatches | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    git reset HEAD -- $BlockedMatches *> $null
    Write-Error "Aborted commit because sensitive files were staged. Check .gitignore."
    exit 1
}

Write-Host "Staged changes summary:" -ForegroundColor Cyan
git status --short

if ($DryRun) {
    Write-Host "`n[DryRun] Would commit with message: `"$Message`"" -ForegroundColor Green
    Write-Host "[DryRun] Would push to $Remote/$Branch" -ForegroundColor Green
    git reset *> $null
    exit 0
}

Write-Host "Committing..." -ForegroundColor Cyan
git commit -m $Message
if ($LASTEXITCODE -ne 0) {
    Write-Error "git commit failed."
    exit 1
}

Write-Host "Pushing to $Remote/$Branch..." -ForegroundColor Cyan
git push $Remote $Branch
if ($LASTEXITCODE -ne 0) {
    Write-Error "git push failed. Pull/rebase or resolve remote changes and retry."
    exit 1
}

Write-Host "Successfully committed and pushed to $Remote/$Branch." -ForegroundColor Green
