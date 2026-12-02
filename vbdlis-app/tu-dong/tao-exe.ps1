# VBDLIS Tự Động – BIÊN DỊCH “VBDLIS Tự Động.exe” (vbdlis-app\) từ tu-dong\khoi-dong.cs bằng trình biên dịch C# có sẵn trong
# Windows (.NET Framework 4 – csc.exe): không tải, không cài gì. Biểu tượng: vbdlis-app\icon\vbdlis.ico.
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch {}
$appDir = Split-Path -Parent $PSScriptRoot
$out = Join-Path $appDir 'VBDLIS Tự Động.exe'
try {
  $csc = @((Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'), (Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe')) |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if (-not $csc) { throw 'Không thấy trình biên dịch C# của .NET Framework 4 (csc.exe).' }
  # biểu tượng: vbdlis-app\icon\vbdlis.ico (vẽ lại: python icon\tao-icon.py)
  $ico = Join-Path $appDir 'icon\vbdlis.ico'
  $opt = @('/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001', "/out:$out", '/r:System.Windows.Forms.dll')
  if (Test-Path -LiteralPath $ico) { $opt += "/win32icon:$ico" }
  $ErrorActionPreference = 'Continue'
  $log = & $csc @opt (Join-Path $PSScriptRoot 'khoi-dong.cs') 2>&1
  $code = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  if ($log) { $log | ForEach-Object { Write-Host $_ } }
  if ($code -ne 0) { throw "Biên dịch lỗi (csc mã $code)." }
  Write-Host "Đã tạo: $out"
} catch {
  Write-Host ('LỖI: ' + $_.Exception.Message)
  exit 1
}
