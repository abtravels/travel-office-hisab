' Starts AB Local App (8788) + Worker (8787) minimized at logon (no focus steal).
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
repo = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
shell.CurrentDirectory = repo
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File """ & repo & "\local\start-local.ps1"""
shell.Run cmd, 7, False
