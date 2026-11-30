$logDir = "C:\Users\cruznzj\.aki\aki_workspace\mlb-odds-dashboard\scripts\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$up = Test-NetConnection -ComputerName "localhost" -Port 5173 -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $up) {
  "$(Get-Date -Format o) frontend not responding -- starting it" | Add-Content "$logDir\ensure-frontend.log"
  Start-Process -FilePath "C:\Users\cruznzj\.aki\bin\bun.exe" -ArgumentList "run","dev" `
    -WorkingDirectory "C:\Users\cruznzj\.aki\aki_workspace\mlb-odds-dashboard\frontend" -WindowStyle Hidden `
    -RedirectStandardOutput "$logDir\frontend.out.log" -RedirectStandardError "$logDir\frontend.err.log"
}
