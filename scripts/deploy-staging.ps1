param(
    [string]$Msg = "Update staging"
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

function Show-Bar {
    param([int]$Percent, [string]$Text)
    if ($Percent -gt 100) { $Percent = 100 }
    $filled = [math]::Floor($Percent / 5)
    $empty = 20 - $filled
    $bar = ("█" * $filled) + ("░" * $empty)
    Write-Progress -Activity "Anbarfy Staging Deploy" -Status "$Percent% - $Text" -PercentComplete $Percent
    Write-Host ("[{0}] {1,3}% | {2}" -f $bar, $Percent, $Text) -ForegroundColor Cyan
}

$log = New-Object System.Collections.Generic.List[string]

Show-Bar 10 "شروع: ارسال تغییرات به گیت‌هاب..."
$log.Add("=== 1. GIT PUSH ===")
git add . 2>&1 | ForEach-Object { $log.Add("$_") }
git commit -m $Msg 2>&1 | ForEach-Object { $log.Add("$_") }
git push 2>&1 | ForEach-Object { $log.Add("$_") }
Show-Bar 25 "گیت‌هاب سینک شد. شروع دیپلوی روی کلادفلر..."

$log.Add("`n=== 2. CLOUDFLARE STAGING DEPLOY ===")
$pct = 30
npx wrangler deploy -c wrangler.staging.json 2>&1 | ForEach-Object {
    $line = "$_"
    $log.Add($line)
    if ($line -match "Building list") { $pct = 35; Show-Bar $pct "لیست‌برداری فایل‌ها..." }
    elseif ($line -match "Starting asset upload") { $pct = 45; Show-Bar $pct "شروع آپلود فایل‌ها به کلادفلر..." }
    elseif ($line -match "Uploaded (\d+) of (\d+) assets") {
        $done = [int]$matches[1]; $total = [int]$matches[2]
        if ($total -gt 0) { $pct = 45 + [math]::Floor(($done / $total) * 30) }
        Show-Bar $pct "آپلود فایل‌ها ($done از $total)..."
    }
    elseif ($line -match "Success! Uploaded") { $pct = 78; Show-Bar $pct "آپلود فایل‌ها کامل شد، در حال ثبت Worker..." }
    elseif ($line -match "Uploaded diar-anbar") { $pct = 85; Show-Bar $pct "Worker آپلود شد، در حال فعال‌سازی..." }
    elseif ($line -match "Deployed diar-anbar") { $pct = 90; Show-Bar $pct "دیپلوی کلادفلر کامل شد!" }
}

Show-Bar 92 "تست مستقل سرور زنده و بررسی سکرت‌ها..."
$log.Add("`n=== 3. STAGING SECRETS (NAMES ONLY) ===")
npx wrangler secret list -c wrangler.staging.json 2>&1 | ForEach-Object { $log.Add("$_") }

$log.Add("`n=== 4. LIVE ENDPOINT VERIFICATION ===")
$health = try { (Invoke-WebRequest -Uri "https://diar-anbar-redesign-stage1-staging.m-karimzade67.workers.dev/api/health" -UseBasicParsing).Content } catch { $_.Exception.Message }
$auditCode = try { (Invoke-WebRequest -Uri "https://diar-anbar-redesign-stage1-staging.m-karimzade67.workers.dev/api/audit-logs" -UseBasicParsing).StatusCode } catch { $_.Exception.Response.StatusCode.value__ }
$log.Add("Health: $health")
$log.Add("Audit without token status: $auditCode")

Show-Bar 98 "ذخیره گزارش در فایل جدید..."
$existing = Get-ChildItem -Filter "report_*.txt" -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.Name -match '^report_(\d+)_') { [int]$matches[1] }
}
$nextNum = if ($existing) { ($existing | Measure-Object -Maximum).Maximum + 1 } else { 1 }
$reportFile = "report_{0:D2}_staging.txt" -f $nextNum

[System.IO.File]::WriteAllLines("$PWD\$reportFile", $log, [System.Text.UTF8Encoding]::new($false))

Show-Bar 100 "پایان! گزارش در تب جدید باز شد ($reportFile)"
Write-Progress -Activity "Anbarfy Staging Deploy" -Completed
code $reportFile
