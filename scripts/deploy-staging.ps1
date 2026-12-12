param([string]$Msg = "Update staging")

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ESC = [char]27

function Draw-Bar {
    param([int]$Pct, [string]$Label, [string]$Extra = "")
    if ($Pct -lt 0) { $Pct = 0 }
    if ($Pct -gt 100) { $Pct = 100 }
    $width = 25
    $filled = [math]::Floor(($Pct / 100) * $width)
    $empty = $width - $filled
    $greenBar = "$ESC[42m" + (" " * $filled) + "$ESC[0m"
    $grayBar  = "$ESC[100m" + (" " * $empty) + "$ESC[0m"
    $badge    = "$ESC[44;97m DEPLOY $ESC[0m"
    $line = "`r$badge [$greenBar$grayBar] $ESC[93m{0,3}%$ESC[0m | {1} {2}          " -f $Pct, $Label, $Extra
    Write-Host -NoNewline $line
}

function Read-SafeText {
    param([string]$Path)
    if (!(Test-Path $Path)) { return "" }
    try {
        $fs = [System.IO.File]::Open($Path, 'Open', 'Read', 'ReadWrite')
        $sr = New-Object System.IO.StreamReader($fs, [System.Text.Encoding]::UTF8)
        $txt = $sr.ReadToEnd()
        $sr.Close(); $fs.Close()
        return $txt
    } catch { return "" }
}

function Run-CmdWithBar {
    param([string]$Cmd, [int]$StartPct, [int]$MaxPct, [string]$Label)
    $id = [guid]::NewGuid().ToString('N')
    $batTmp = Join-Path $env:TEMP "anb_$id.cmd"
    $outTmp = Join-Path $env:TEMP "anb_$id.out"
    $errTmp = Join-Path $env:TEMP "anb_$id.err"
    [System.IO.File]::WriteAllText($batTmp, "@echo off`r`nchcp 65001 >nul`r`n$Cmd`r`n", [System.Text.UTF8Encoding]::new($false))
    $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$batTmp`"" -NoNewWindow -PassThru -RedirectStandardOutput $outTmp -RedirectStandardError $errTmp
    $spin = @('|','/','-','\')
    $i = 0
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $curPct = $StartPct
    while (-not $proc.HasExited) {
        $sec = [math]::Floor($sw.Elapsed.TotalSeconds)
        if ($curPct -lt $MaxPct -and ($i % 6 -eq 0) -and $i -gt 0) { $curPct++ }
        $rawOut = Read-SafeText $outTmp
        if ($rawOut -match "Uploaded (\d+) of (\d+) assets") {
            $m = [regex]::Matches($rawOut, "Uploaded (\d+) of (\d+) assets")
            $last = $m[$m.Count - 1]
            $d = [int]$last.Groups[1].Value; $t = [int]$last.Groups[2].Value
            if ($t -gt 0) { $curPct = [math]::Max($curPct, $StartPct + [math]::Floor(($d / $t) * ($MaxPct - $StartPct - 5))) }
        }
        Draw-Bar $curPct $Label ("$($spin[$i % 4]) ${sec}s")
        Start-Sleep -Milliseconds 350
        $i++
    }
    $sw.Stop()
    $res = ((Read-SafeText $outTmp) + "`n" + (Read-SafeText $errTmp)).Trim()
    Remove-Item $batTmp, $outTmp, $errTmp -Force -ErrorAction SilentlyContinue
    return $res
}

$log = New-Object System.Collections.Generic.List[string]
Write-Host ""

# 1. Git Push
Draw-Bar 5 "Git Push..."
$log.Add("=== 1. GIT PUSH ===")
$log.Add((Run-CmdWithBar "git add . && (git commit -m `"$Msg`" || echo Nothing to commit) && git push" 5 25 "Git Push..."))

# 2. Check/Set JWT_SECRET on Staging
$secCheck = Run-CmdWithBar "npx wrangler secret list -c wrangler.staging.json" 25 32 "Checking Secrets..."
if ($secCheck -notmatch "JWT_SECRET") {
    $randKey = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    $secTmp = Join-Path $env:TEMP "anb_sec_$([guid]::NewGuid().ToString('N')).txt"
    [System.IO.File]::WriteAllText($secTmp, $randKey, [System.Text.UTF8Encoding]::new($false))
    $null = Run-CmdWithBar "npx wrangler secret put JWT_SECRET -c wrangler.staging.json < `"$secTmp`"" 32 38 "Setting JWT_SECRET..."
    Remove-Item $secTmp -Force -ErrorAction SilentlyContinue
    $secCheck = Run-CmdWithBar "npx wrangler secret list -c wrangler.staging.json" 38 40 "Verifying Secrets..."
}

# 3. Cloudflare Staging Deploy
$log.Add("`n=== 2. CLOUDFLARE STAGING DEPLOY ===")
$log.Add((Run-CmdWithBar "npx wrangler deploy -c wrangler.staging.json" 40 88 "Cloudflare Deploy..."))

# 4. Live Verification
Draw-Bar 90 "Checking Live Server..."
$log.Add("`n=== 3. STAGING SECRETS (NAMES ONLY) ===")
$log.Add($secCheck)
$log.Add("`n=== 4. LIVE ENDPOINT VERIFICATION ===")
$health = try { (Invoke-WebRequest -Uri "https://diar-anbar-redesign-stage1-staging.m-karimzade67.workers.dev/api/health" -UseBasicParsing -TimeoutSec 15).Content } catch { $_.Exception.Message }
$auditCode = try { [int](Invoke-WebRequest -Uri "https://diar-anbar-redesign-stage1-staging.m-karimzade67.workers.dev/api/audit-logs" -UseBasicParsing -TimeoutSec 15).StatusCode } catch { [int]$_.Exception.Response.StatusCode }
$log.Add("Health: $health")
$log.Add("Audit without token status: $auditCode")

# 5. Open Report in SAME VS Code window from Temp
$stamp = Get-Date -Format "HHmmss"
$reportPath = Join-Path $env:TEMP "anbarfy_report_$stamp.txt"
[System.IO.File]::WriteAllLines($reportPath, $log, [System.Text.UTF8Encoding]::new($false))

Draw-Bar 100 "Completed! Report opened."
Write-Host "`n"
code -r "$reportPath"
