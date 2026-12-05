'use strict';
// Thông báo của Windows (góc phải màn hình) khi app cần bạn: captcha, hết phiên, cửa sổ Chrome bị đóng, hết lượt… – thấy được cả khi đã đóng
// bảng điều khiển. Thông báo “cần bạn” nằm lại tới khi bạn đóng hoặc luồng chạy tiếp (boBao). Chỉ hiện trên máy này, không gửi đi đâu;
// nơi gọi đã che tên người, số giấy tờ. Không cài gì, không sửa registry: dùng sẵn tên ứng dụng “Windows PowerShell”.
const { spawn } = require('node:child_process');

const UNG_DUNG = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe';
const NHOM = 'vbdlis' + (process.env.VBDLIS_APP_GOC ? '-thu' : '');
const xml = (s) => String(s || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ps = (s) => "'" + String(s).replace(/['‘’‚‛]/g, '$&$&') + "'";

// lệnh chạy lần lượt: báo rồi bỏ báo (cùng thẻ) không bị ngược thứ tự
let hang = Promise.resolve();
function chay(script) {
  hang = hang.then(() => new Promise((xong) => {
    const ma = Buffer.from("$ErrorActionPreference = 'Stop'\n" + script, 'utf16le').toString('base64');
    let p;
    try { p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', ma], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) { xong(e.message); return; }
    let loi = '';
    const hen = setTimeout(() => { try { p.kill(); } catch {} }, 15000);
    p.stderr.on('data', (d) => { loi += d; });
    p.on('error', (e) => { clearTimeout(hen); xong(e.message); });
    p.on('close', (c) => { clearTimeout(hen); xong(c === 0 ? '' : loi.trim().slice(0, 300) || 'mã thoát ' + c); });
    p.unref();
  }));
  return hang; // '' = được, khác = lỗi
}

const NAP = `[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
`;

// the: cùng thẻ thì thông báo mới thay thông báo cũ; nam = nằm lại tới khi đóng
function bao({ tieuDe, noiDung, the = 'chung', nam = false }) {
  const x = `<toast${nam ? ' scenario="reminder"' : ''}><visual><binding template="ToastGeneric"><text>${xml(tieuDe)}</text><text>${xml(noiDung)}</text><text placement="attribution">VBDLIS Tự Động</text></binding></visual>` +
    `${nam ? '<actions><action content="Đã biết" arguments="dismiss" activationType="system"/></actions>' : ''}<audio src="ms-winsoundevent:Notification.${nam ? 'Reminder' : 'Default'}"/></toast>`;
  return chay(`${NAP}$x = New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml(${ps(x)})
$t = New-Object Windows.UI.Notifications.ToastNotification $x
$t.Tag = ${ps(the)}; $t.Group = ${ps(NHOM)}
$t.ExpirationTime = [DateTimeOffset]::Now.AddHours(12)
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier(${ps(UNG_DUNG)}).Show($t)`);
}

const boBao = (the) => chay(`${NAP}[Windows.UI.Notifications.ToastNotificationManager]::History.Remove(${ps(the)}, ${ps(NHOM)}, ${ps(UNG_DUNG)})`);
const boHet = () => chay(`${NAP}[Windows.UI.Notifications.ToastNotificationManager]::History.RemoveGroup(${ps(NHOM)}, ${ps(UNG_DUNG)})`);

module.exports = { bao, boBao, boHet };
