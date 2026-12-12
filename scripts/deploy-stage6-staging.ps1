param([string]$Msg = "Stage 6 security & audit fixes")

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ESC = [char]27
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -eq "main") {
    Write-Host "ABORTED: Cannot run stage-6 staging deploy from 'main' branch." -ForegroundColor Red
    exit 1
}

function Draw-Bar {
    param([int]$Pct, [string]$Label, [string]$Extra = "")
    if ($Pct -lt 0) { $Pct = 0 }
    if ($Pct -gt 100) { $Pct = 100 }
    $width = 25
    $filled = [math]::Floor(($Pct / 100) * $width)
    $empty = $width - $filled
    $greenBar = "$ESC[42m" + (" " * $filled) + "$ESC[0m"
    $grayBar  = "$ESC[100m" + (" " * $empty) + "$ESC[0m"
    $badge    = "$ESC[44;97m STAGE6 $ESC[0m"
    Write-Host -NoNewline ("`r$badge [$greenBar$grayBar] $ESC[93m{0,3}%$ESC[0m | {1} {2}          " -f $Pct, $Label, $Extra)
}

function Run-Step {
    param([string]$Cmd, [int]$StartPct, [int]$MaxPct, [string]$Label, [string]$WorkDir = $PWD.Path)
    $id = [guid]::NewGuid().ToString('N')
    $batTmp = Join-Path $env:TEMP "st6_$id.cmd"
    $outTmp = Join-Path $env:TEMP "st6_$id.out"
    $errTmp = Join-Path $env:TEMP "st6_$id.err"
    [System.IO.File]::WriteAllText($batTmp, "@echo off`r`nchcp 65001 >nul`r`ncd /d `"$WorkDir`"`r`n$Cmd`r`n", [System.Text.UTF8Encoding]::new($false))
    $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$batTmp`"" -NoNewWindow -PassThru -RedirectStandardOutput $outTmp -RedirectStandardError $errTmp
    $spin = @('|','/','-','\'); $i = 0; $cur = $StartPct
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    while (-not $proc.HasExited) {
        $sec = [math]::Floor($sw.Elapsed.TotalSeconds)
        if ($cur -lt $MaxPct -and ($i % 5 -eq 0) -and $i -gt 0) { $cur++ }
        Draw-Bar $cur $Label ("$($spin[$i % 4]) ${sec}s")
        Start-Sleep -Milliseconds 350; $i++
    }
    $sw.Stop()
    $out = if (Test-Path $outTmp) { Get-Content $outTmp -Raw -Encoding UTF8 } else { "" }
    $err = if (Test-Path $errTmp) { Get-Content $errTmp -Raw -Encoding UTF8 } else { "" }
    Remove-Item $batTmp, $outTmp, $errTmp -Force -ErrorAction SilentlyContinue
    return @{ Code = $proc.ExitCode; Output = ("$out`n$err").Trim() }
}

$log = New-Object System.Collections.Generic.List[string]
Write-Host ""

# 1. Run local tests first
$tRes = Run-Step "node ..\..\scripts\run-stage6-tests.mjs" 5 25 "Running unit tests..." "$PWD\redesign\stage3"
$log.Add("=== 1. UNIT TESTS (Exit: $($tRes.Code)) ===")
$log.Add($tRes.Output)
if ($tRes.Code -ne 0) {
    Draw-Bar 100 "FAILED: Unit tests failed. Deploy aborted."
    Write-Host "`n"
    $failPath = Join-Path $PWD ".vscode\report_test_failed.txt"
    [System.IO.File]::WriteAllLines($failPath, $log, [System.Text.UTF8Encoding]::new($false))
    code --reuse-window "$failPath"
    exit 1
}

# 2. Git commit & push branch
$gRes = Run-Step "git add . && (git commit -m `"$Msg`" || echo Nothing to commit) && git push -u origin $branch" 25 45 "Syncing Git branch..."
$log.Add("`n=== 2. GIT SYNC ($branch) ===")
$log.Add($gRes.Output)

# 3. Apply idempotent D1 migration 0010 on staging DB
$mRes = Run-Step "npx wrangler d1 execute anbar-redesign-stage1-staging-db --remote -y --file=migrations\0010_stage6_audit_immutability.sql" 45 62 "Applying D1 immutability triggers..." "$PWD\redesign\stage3"
$log.Add("`n=== 3. D1 MIGRATION 0010 ===")
$log.Add($mRes.Output)

# 4. Deploy Worker to staging domain (serves BOTH /app and /admin)
$dRes = Run-Step "npx wrangler deploy -c `"$PWD\redesign\stage3\wrangler.toml`"" 62 88 "Deploying staging worker..." "$PWD\redesign\stage3"
$log.Add("`n=== 4. CLOUDFLARE STAGING DEPLOY ===")
$log.Add($dRes.Output)

# 5. Live checks: /app, /admin, /api/health, and D1 tamper test
Draw-Bar 90 "Verifying /app, /admin & D1 tamper lock..."
$base = "https://diar-anbar-redesign-stage1-staging.m-karimzade67.workers.dev"
$cApp    = try { [int](Invoke-WebRequest -Uri "$base/app" -UseBasicParsing -TimeoutSec 15).StatusCode } catch { $_.Exception.Message }
$cAdmin  = try { [int](Invoke-WebRequest -Uri "$base/admin" -UseBasicParsing -TimeoutSec 15).StatusCode } catch { $_.Exception.Message }
$cRoot   = try { [int](Invoke-WebRequest -Uri "$base/" -UseBasicParsing -TimeoutSec 15).StatusCode } catch { $_.Exception.Message }
$tamper  = Run-Step "npx wrangler d1 execute anbar-redesign-stage1-staging-db --remote --command `"DELETE FROM audit_events WHERE seq = 1;`"" 92 98 "Testing D1 tamper lock..." "$PWD\redesign\stage3"

$log.Add("`n=== 5. LIVE VERIFICATION (STAGING /app & /admin) ===")
$log.Add("GET /      : $cRoot")
$log.Add("GET /app   : $cApp")
$jsLive = try { (Invoke-WebRequest -Uri "$base/assets/app.js" -UseBasicParsing -TimeoutSec 15).Content } catch { "" }
$hasTehran = $jsLive.Contains("Asia/Tehran")
$hasRefresh = $jsLive.Contains("refresh-audit")
$log.Add("GET /admin : $cAdmin")
$log.Add("STAGING LIVE CODE CHECK -> Asia/Tehran: $hasTehran | refresh-audit: $hasRefresh")
$log.Add("`n=== 6. D1 TAMPER TEST (MUST FAIL WITH SECURITY VIOLATION) ===")
$tamperUpd = Run-Step "npx wrangler d1 execute anbar-redesign-stage1-staging-db --remote --command `"UPDATE audit_events SET action = 'TAMPERED' WHERE seq = 1;`"" 95 99 "Testing D1 UPDATE lock..." "$PWD\redesign\stage3"
$log.Add("--- DELETE TEST ---")
$log.Add($tamper.Output)
$log.Add("--- UPDATE TEST ---")
$log.Add($tamperUpd.Output)

New-Item -ItemType Directory -Force -Path ".vscode" | Out-Null
$existing = Get-ChildItem ".vscode" -Filter "report_*.txt" -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.Name -match '^report_(\d+)_') { [int]$matches[1] }
}
$nextNum = if ($existing) { [int](($existing | Measure-Object -Maximum).Maximum) + 1 } else { 9 }
$reportName = "report_{0:D2}_stage6_deploy.txt" -f $nextNum
$reportPath = Join-Path $PWD ".vscode\$reportName"
[System.IO.File]::WriteAllLines($reportPath, $log, [System.Text.UTF8Encoding]::new($false))

Draw-Bar 100 "Done! Opened $reportName"
Write-Host "`n"
code --reuse-window "$reportPath"