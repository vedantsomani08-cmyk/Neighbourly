$ErrorActionPreference = 'Continue'
Write-Host ''
Write-Host '  Neighbourly public link' -ForegroundColor Cyan
Write-Host '  Make sure the "start" window is open first.'
Write-Host ''
if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
  Write-Host '  cloudflared is not installed. Run this once in a terminal:' -ForegroundColor Yellow
  Write-Host '      winget install --id Cloudflare.cloudflared'
  Write-Host '  then CLOSE this window, open a new terminal, and run share again.'
  exit 1
}
$log = Join-Path $PSScriptRoot 'share-log.txt'
Remove-Item $log -ErrorAction SilentlyContinue
Write-Host '  Creating your link, please wait (up to 30 seconds)...'
$p = Start-Process cloudflared -ArgumentList 'tunnel','--protocol','http2','--edge-ip-version','4','--url','http://127.0.0.1:3000' -RedirectStandardError $log -NoNewWindow -PassThru
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $log) {
    $text = Get-Content $log -Raw -ErrorAction SilentlyContinue
    if ($text -match 'https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com') { $url = $Matches[0] }
  }
  if ($p.HasExited) { break }
}
if ($url) {
  try { Set-Clipboard -Value $url } catch {}
  Write-Host ''
  Write-Host '  ==============================================================' -ForegroundColor Green
  Write-Host '   YOUR PUBLIC LINK (already copied, and opening in your browser):' -ForegroundColor Green
  Write-Host ''
  Write-Host "   $url" -ForegroundColor White
  Write-Host ''
  Write-Host '   1) In the browser tab that opens, sign in again.'
  Write-Host '   2) Open your community > ... menu > Invite neighbours.'
  Write-Host '   3) Send that invite link to your friend.'
  Write-Host '   Keep this window open. Closing it turns the link off.'
  Write-Host '  ==============================================================' -ForegroundColor Green
  Write-Host ''
  Write-Host '  Waiting for the link to go live (about 30 seconds)...' -ForegroundColor Cyan
  for ($j = 0; $j -lt 60; $j++) {
    $t = Get-Content $log -Raw -ErrorAction SilentlyContinue
    if ($t -match 'Registered tunnel connection') { break }
    Start-Sleep -Seconds 1
  }
  $host_ = ([uri]$url).Host
  for ($j = 0; $j -lt 45; $j++) {
    try { Resolve-DnsName $host_ -Server 1.1.1.1 -ErrorAction Stop | Out-Null; break } catch { Start-Sleep -Seconds 2 }
  }
  Start-Sleep -Seconds 10
  ipconfig /flushdns | Out-Null
  Write-Host '  Link is ready. Opening it now.' -ForegroundColor Green
  Start-Process $url
  Wait-Process -Id $p.Id
} else {
  Write-Host ''
  Write-Host '  Could not create the link. Last lines from cloudflared:' -ForegroundColor Yellow
  if (Test-Path $log) { Get-Content $log -Tail 15 }
  Write-Host ''
  Write-Host '  Check your internet connection and that the "start" window is running, then try again.'
}
