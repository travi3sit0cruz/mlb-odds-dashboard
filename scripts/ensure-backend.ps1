$logDir = "C:\Users\cruznzj\.aki\aki_workspace\mlb-odds-dashboard\scripts\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$up = Test-NetConnection -ComputerName "localhost" -Port 4000 -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $up) {
  "$(Get-Date -Format o) backend not responding -- starting it" | Add-Content "$logDir\ensure-backend.log"
  Start-Process -FilePath "C:\Users\cruznzj\.aki\bin\bun.exe" -ArgumentList "run","dev" `
    -WorkingDirectory "C:\Users\cruznzj\.aki\aki_workspace\mlb-odds-dashboard\backend" -WindowStyle Hidden `
    -RedirectStandardOutput "$logDir\backend.out.log" -RedirectStandardError "$logDir\backend.err.log"
}
