$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
  $csc = "C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
}
if (-not (Test-Path $csc)) {
  Write-Error "Microsoft .NET Framework C# compiler (csc.exe) not found."
  exit 1
}

& $csc /nologo /target:winexe /optimize /reference:System.Windows.Forms.dll /out:"$PSScriptRoot\ContiList-Admin.exe" "$PSScriptRoot\ContiListAdmin.cs"
if ($LASTEXITCODE -eq 0) {
  Write-Host "Built desktop-admin\ContiList-Admin.exe successfully!"
}
