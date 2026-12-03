' Launches ensure-backend.ps1 via WScript.Shell.Run with window style 0
' (fully hidden -- no brief console flash the way a direct Task Scheduler
' -> powershell.exe launch produces).
Set objShell = CreateObject("WScript.Shell")
objShell.Run "powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File ""C:\Users\cruznzj\.aki\aki_workspace\mlb-odds-dashboard\scripts\ensure-backend.ps1""", 0, True
