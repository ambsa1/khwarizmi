# تحميل كتب المنهج السوداني (الصف الأول لحد السادس) من موقع كتابك المدرسي
# كل صف في مجلد باسمه، جنب الملف ده. التشغيل التاني بيكمّل الناقص بس.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

$Base = $PSScriptRoot
$UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
$Parallel = 4
$Root = 'https://www.alktab24.com/%d8%a7%d9%84%d9%85%d9%86%d9%87%d8%ac-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86%d9%8a/'
$Grades = [ordered]@{
  'الصف الأول'  = '%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%b5%d9%81-%d8%a7%d9%84%d8%a7%d9%88%d9%84-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
  'الصف الثاني' = '%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%b5%d9%81-%d8%a7%d9%84%d8%ab%d8%a7%d9%86%d9%8a-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
  'الصف الثالث' = '%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%b5%d9%81-%d8%a7%d9%84%d8%ab%d8%a7%d9%84%d8%ab-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
  'الصف الرابع' = '%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%b5%d9%81-%d8%a7%d9%84%d8%b1%d8%a7%d8%a8%d8%b9-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
  'الصف الخامس' = '%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%ae%d8%a7%d9%85%d8%b3-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
  'الصف السادس' = '%d8%a7%d9%84%d8%b5%d9%81-%d8%a7%d9%84%d8%b3%d8%a7%d8%af%d8%b3-%d8%a7%d9%84%d8%b3%d9%88%d8%af%d8%a7%d9%86/'
}

function Get-Html([string]$url) {
  for ($i = 1; $i -le 3; $i++) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -UserAgent $UA -TimeoutSec 60
      return [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
    } catch {
      $resp = $_.Exception.Response
      if ($resp -and [int]$resp.StatusCode -eq 404) { return $null }
      Start-Sleep -Seconds (2 * $i)
    }
  }
  return $null
}

function Clean-Name([string]$t) {
  $t = [Net.WebUtility]::HtmlDecode(($t -replace '<[^>]+>', ' '))
  $drop = 'كتاب','الصف','صف','اساسي','أساسي','الاساس','السودان','السوداني','pdf','PDF',
          'الاول','الأول','الثاني','الثالث','الرابع','الخامس','السادس','للصف'
  $words = $t -split '\s+' | Where-Object { $_ -and ($drop -notcontains $_) -and ($_ -notmatch '^\d{4}$') -and ($_ -notmatch '^[-–|]$') }
  $n = ($words -join ' ').Trim()
  $n = $n -replace '[\\/:*?"<>|]', ''
  return $n
}

# ---------- ١. جمع الكتب ----------
Write-Host "`nبجمع قائمة الكتب..." -ForegroundColor Cyan
$books = New-Object System.Collections.ArrayList
foreach ($g in $Grades.Keys) {
  $slug = $Grades[$g]
  $seen = @{}
  for ($p = 1; $p -le 10; $p++) {
    $url = $Root + $slug + $(if ($p -gt 1) { "page/$p/" } else { '' })
    $html = Get-Html $url
    if (-not $html) { break }
    $new = 0
    foreach ($m in [regex]::Matches($html, 'href="(https://www\.alktab24\.com/books/[^"#?]+)"')) {
      $u = $m.Groups[1].Value
      if (-not $seen.ContainsKey($u)) { $seen[$u] = 1; $new++ }
    }
    if ($new -eq 0) { break }
  }
  $names = @{}
  $count = 0
  foreach ($u in $seen.Keys) {
    $bh = Get-Html $u
    if (-not $bh) { continue }
    # الكتاب لازم يكون تابع للصف ده (الرابط في مسار الصفحة)
    $plain = [Uri]::UnescapeDataString($slug)
    if (($bh.ToLower().IndexOf($slug.ToLower()) -lt 0) -and ($bh.IndexOf($plain) -lt 0)) { continue }
    $id = $null
    $m = [regex]::Match($bh, 'drive\.usercontent\.google\.com/[^"''\s]*?[?&](?:amp;)?id=([\w-]{20,})')
    if (-not $m.Success) { $m = [regex]::Match($bh, 'drive\.google\.com/file/d/([\w-]{20,})') }
    if (-not $m.Success) { $m = [regex]::Match($bh, '[?&](?:amp;)?id=([\w-]{25,})') }
    if ($m.Success) { $id = $m.Groups[1].Value } else { Write-Host "  ما لقيت رابط تحميل: $u" -ForegroundColor Yellow; continue }
    $h1 = [regex]::Match($bh, '<h1[^>]*>([\s\S]*?)</h1>')
    $name = if ($h1.Success) { Clean-Name $h1.Groups[1].Value } else { '' }
    if (-not $name) { $name = "كتاب $id" }
    $base = $name; $k = 2
    while ($names.ContainsKey($name)) { $name = "$base ($k)"; $k++ }
    $names[$name] = 1
    [void]$books.Add([pscustomobject]@{ Grade = $g; Name = $name; Id = $id; Page = $u })
    $count++
  }
  Write-Host ("  {0}: {1} كتاب" -f $g, $count)
}

# ---------- ٢. التحميل ----------
$dl = {
  param($id, $out, $ua)
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $tmp = "$out.part"
  $url = "https://drive.usercontent.google.com/download?id=$id&export=download&confirm=t"
  for ($i = 1; $i -le 4; $i++) {
    try {
      Invoke-WebRequest -Uri $url -UseBasicParsing -UserAgent $ua -OutFile $tmp -TimeoutSec 900
      $fs = [IO.File]::OpenRead($tmp); $b = New-Object byte[] 4; [void]$fs.Read($b, 0, 4); $fs.Close()
      if ([Text.Encoding]::ASCII.GetString($b) -eq '%PDF') { Move-Item $tmp $out -Force; return 'OK' }
      $h = [IO.File]::ReadAllText($tmp)
      $u = [regex]::Match($h, 'name="uuid" value="([^"]+)"')
      if ($u.Success) { $url = "https://drive.usercontent.google.com/download?id=$id&export=download&confirm=t&uuid=$($u.Groups[1].Value)" }
    } catch {}
    Start-Sleep -Seconds (4 * $i)
  }
  Remove-Item $tmp -ErrorAction SilentlyContinue
  return 'FAIL'
}

function Is-Pdf([string]$p) {
  if (-not (Test-Path -LiteralPath $p)) { return $false }
  if ((Get-Item -LiteralPath $p).Length -lt 10240) { return $false }
  $fs = [IO.File]::OpenRead($p); $b = New-Object byte[] 4; [void]$fs.Read($b, 0, 4); $fs.Close()
  return ([Text.Encoding]::ASCII.GetString($b) -eq '%PDF')
}

Write-Host "`nبحمّل ($($books.Count) كتاب، $Parallel في نفس الوقت)..." -ForegroundColor Cyan
$jobs = @{}
$skipped = 0
for ($i = 0; $i -lt $books.Count; $i++) {
  $bk = $books[$i]
  $dir = Join-Path $Base $bk.Grade
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
  $out = Join-Path $dir ($bk.Name + '.pdf')
  if (Is-Pdf $out) { $skipped++; continue }
  while (@(Get-Job -State Running).Count -ge $Parallel) { Start-Sleep -Milliseconds 500 }
  $j = Start-Job -ScriptBlock $dl -ArgumentList $bk.Id, $out, $UA
  $jobs[$j.Id] = $bk
}
if ($jobs.Count) { Wait-Job -Job (Get-Job) | Out-Null }

$fail = New-Object System.Collections.ArrayList
foreach ($j in Get-Job) {
  $r = Receive-Job $j
  $bk = $jobs[$j.Id]
  if ($bk) {
    if ($r -eq 'OK') { Write-Host ("  تم: {0} / {1}" -f $bk.Grade, $bk.Name) -ForegroundColor Green }
    else { [void]$fail.Add($bk); Write-Host ("  فشل: {0} / {1}" -f $bk.Grade, $bk.Name) -ForegroundColor Red }
  }
  Remove-Job $j
}

# ---------- ٣. التقرير ----------
$lines = @("تقرير التحميل — $(Get-Date -Format 'yyyy-MM-dd HH:mm')", '')
foreach ($g in $Grades.Keys) {
  $dir = Join-Path $Base $g
  $n = if (Test-Path -LiteralPath $dir) { @(Get-ChildItem -LiteralPath $dir -Filter *.pdf).Count } else { 0 }
  $lines += "$g : $n كتاب"
}
if ($fail.Count) {
  $lines += ''; $lines += 'ما اتحمّل (شغّل الملف تاني عشان يحاول تاني):'
  foreach ($f in $fail) { $lines += "- $($f.Grade) / $($f.Name)  $($f.Page)" }
}
$report = Join-Path $Base '_تقرير-التحميل.txt'
[IO.File]::WriteAllLines($report, $lines, (New-Object Text.UTF8Encoding $true))
# الكتب ما تدخل مستودع الكود
$gi = Join-Path $Base '.gitignore'
if (-not (Test-Path -LiteralPath $gi)) { [IO.File]::WriteAllText($gi, "*`n") }

Write-Host ''
$lines | ForEach-Object { Write-Host $_ }
Write-Host ("`nخلص. اتخطّى {0} كتاب كان محمّل من قبل." -f $skipped) -ForegroundColor Cyan
