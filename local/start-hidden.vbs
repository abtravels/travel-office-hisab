' Starts AB Local App (8788) + Worker (8787) hidden at logon (no console window).
Set shell = CreateObject("WScript.Shell")
fso = CreateObject("Scripting.FileSystemObject")
repo = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
shell.CurrentDirectory = repo
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & repo & "\local\start-local.ps1"""
shell.Run cmd, 0, False
