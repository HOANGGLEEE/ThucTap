# VBDLIS Tự Động – BIÊN DỊCH “VBDLIS Tự Động.exe” (vbdlis-app\) từ tu-dong\khoi-dong.cs bằng trình biên dịch C# có sẵn trong
# Windows (.NET Framework 4 – csc.exe): không tải, không cài gì. Biểu tượng: vbdlis-app\icon\vbdlis.ico.
# [app] 06.12-12: exe là cửa sổ riêng của app, cần tu-dong\webview2 (Microsoft.Web.WebView2 1.0.4370.26). Đóng cửa sổ app (cả ở khay đồng hồ)
# trước khi biên dịch lại – exe đang mở thì Windows không cho ghi đè.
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
  $wv = Join-Path $PSScriptRoot 'webview2'
  foreach ($d in 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll') { if (-not (Test-Path -LiteralPath (Join-Path $wv $d))) { throw "Thiếu tu-dong\webview2\$d." } }
  $opt = @('/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001', "/out:$out", '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll',
    ('/r:' + (Join-Path $wv 'Microsoft.Web.WebView2.Core.dll')), ('/r:' + (Join-Path $wv 'Microsoft.Web.WebView2.WinForms.dll')))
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
