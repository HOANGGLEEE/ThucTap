'use strict';
// [app] 06.12-11 (bạn: “web nó hay đăng xuất tài khoản của tôi ra tôi muốn là app tự điền tài khoản mật khẩu”): mật khẩu VBDLIS bạn lưu trong
// Cài đặt được mã hoá bằng Windows (DPAPI, ConvertFrom-SecureString) theo tài khoản Windows đang dùng: chỉ tài khoản Windows này trên máy này giải
// được; tệp cài đặt chỉ chứa chuỗi đã mã hoá. Mật khẩu đi qua stdin của PowerShell (không nằm trên dòng lệnh), không ghi nhật ký, không gửi về bảng.
const { spawn } = require('node:child_process');

const DAU = "$ErrorActionPreference = 'Stop'; [Console]::InputEncoding = [Text.UTF8Encoding]::new($false); "
  + '[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false); $v = [Console]::In.ReadToEnd(); ';

function ps(lenh, vao) {
  return new Promise((ok, loi) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', DAU + lenh], { windowsHide: true });
    const ra = [];
    let sai = '';
    const hen = setTimeout(() => { try { p.kill(); } catch {} }, 20000);
    p.stdout.on('data', (b) => ra.push(b));
    p.stderr.on('data', (b) => { sai += b; });
    p.on('error', (e) => { clearTimeout(hen); loi(e); });
    p.on('close', (c) => {
      clearTimeout(hen);
      if (c === 0) ok(Buffer.concat(ra).toString('utf8'));
      else loi(new Error('PowerShell: ' + (String(sai).trim().split('\n')[0] || 'mã ' + c)));
    });
    p.stdin.end(Buffer.from(String(vao), 'utf8'));
  });
}

async function maHoa(mk) {
  if (!mk) throw new Error('mật khẩu trống');
  const r = (await ps('[Console]::Out.Write((ConvertTo-SecureString -String $v -AsPlainText -Force | ConvertFrom-SecureString))', mk)).trim();
  if (!/^[0-9a-f]{40,}$/i.test(r)) throw new Error('không mã hoá được mật khẩu');
  return r;
}

async function giaiMa(ma) {
  return ps('$s = ConvertTo-SecureString -String $v.Trim(); $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); '
    + 'try { [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }', ma);
}

module.exports = { maHoa, giaiMa };
