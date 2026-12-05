'use strict';
// Đang chạy thì Windows không tự ngủ (SetThreadExecutionState – yêu cầu tạm của một tiến trình, không đổi cài đặt máy; màn hình vẫn tự tắt được).
// Tiến trình PowerShell ẩn giữ yêu cầu đó, tự thoát khi app tắt. Đóng nắp laptop / bấm Sleep thì máy vẫn ngủ.
const { spawn } = require('node:child_process');

const LENH = (pid) => [
  "$t = Add-Type -PassThru -Name VtMay -Namespace VtApp -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);'",
  '$r = $t::SetThreadExecutionState([uint32]2147483649)', // ES_CONTINUOUS | ES_SYSTEM_REQUIRED
  'Write-Output "dat $r"',
  `while (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { Start-Sleep -Seconds 10 }`,
].join('; ');

// trả hàm thôi giữ
function giuMayThuc(khiXong) {
  let p = null;
  try {
    p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', LENH(process.pid)], { windowsHide: true, stdio: ['ignore', khiXong ? 'pipe' : 'ignore', 'ignore'] });
    p.on('error', () => {});
    if (khiXong) p.stdout.on('data', (d) => khiXong(String(d)));
    p.unref();
  } catch {}
  return () => { try { if (p) p.kill(); } catch {} };
}

module.exports = { giuMayThuc };
