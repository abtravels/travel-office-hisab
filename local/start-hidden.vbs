' Starts the local Worker + local app server hidden at logon (no console window).
Set shell = CreateObject("WScript.Shell")
fso = CreateObject("Scripting.FileSystemObject")
repo = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
shell.CurrentDirectory = repo
shell.Run "node """ & repo & "\local\serve-local.mjs""", 0, False
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & repo & "\local\start-local.ps1"""
shell.Run cmd, 0, False
