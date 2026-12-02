'use strict';
// Tạo trang/bang-dien.js: NGUYÊN bảng điền của tiện ích “VBDLIS Điền Nhanh” (panel.js) + vài chỗ nối với app.
//   node trang/tao-bang-dien.js [--panel <panel.js>]
// App dùng bản này cho Phường Việt Yên (chuyên viên) và cho luồng Lãnh đạo của cả hai đơn vị. Mỗi chỗ sửa phải khớp đúng MỘT chỗ trong
// panel.js – tiện ích đổi nhiều thì lệnh này dừng và báo chỗ không khớp (không tạo ra bản sai).
const fs = require('node:fs');
const path = require('node:path');

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const PANEL = path.resolve(arg('--panel', path.join(__dirname, '..', '..', '..', 'vbdlis-dien-nhanh', 'panel.js')));
const OUT = path.join(__dirname, 'bang-dien.js');

let s = fs.readFileSync(PANEL, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const ver = (/const PANEL_VERSION = '([\d.]+)'/.exec(s) || [])[1];
if (!ver) throw new Error('không thấy PANEL_VERSION trong ' + PANEL);

function sua(ten, cu, moi) {
  const n = s.split(cu).length - 1;
  if (n !== 1) throw new Error(`chỗ nối “${ten}”: thấy ${n} chỗ khớp trong panel.js ${ver} (cần đúng 1) – sửa lại tao-bang-dien.js`);
  s = s.replace(cu, () => moi);
}

sua('cần bạn', '  function needYou(text, kind, opt) {\n', "  function needYou(text, kind, opt) {\n    window.__vtNeed = { text: String(text || ''), at: Date.now(), ngay: !!(opt && opt.sticky), chay: !!S.running };\n");
sua('hết cần bạn', '  function stopNeed() {\n', '  function stopNeed() {\n    window.__vtNeed = null;\n');
sua('dừng an toàn', '  async function autoTick() {\n', '  async function autoTick() {\n    if (window.__vtDungSau && !S.running) return; // app: dừng an toàn – không bắt đầu lần chạy mới\n');
sua('tên bảng', '<b>VBDLIS Điền Nhanh <small', '<b>VBDLIS Tự Động <small');
sua('câu mất kết nối', /const DEAD_MSG = '[^'\n]*';/.exec(s)[0], "const DEAD_MSG = 'Bảng này đã mất kết nối với app VBDLIS Tự Động – bấm ▶ Chạy ở bảng điều khiển.';");
// đơn vị, vai trò, dữ liệu, đóng bảng: do app lo
sua('ẩn phần app lo', '`<style>${CSS}</style>', '`<style>${CSS}\n#unitRow,#roleRow,#close,#dataBtn,#q4Btn,#q4Xls,#q4Clr{display:none !important}</style>');

const duoi = `
  // ---------- app VBDLIS Tự Động: đọc tình trạng + bật / tắt 🤖 ----------
  {
    const chu = (el) => (el && el.style.display !== 'none' ? String(el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim() : '');
    // câu báo không kèm chữ của nút (“Chọn”, “Đóng”…)
    const boNut = (el) => {
      let t = chu(el);
      if (t) for (const b of [...el.querySelectorAll('button')].reverse()) { const n = chu(b), i = n ? t.lastIndexOf(n) : -1; if (i >= 0) t = (t.slice(0, i) + ' ' + t.slice(i + n.length)).trim(); }
      return t;
    };
    window.__vtBang = {
      phienBan: PANEL_VERSION,
      tt() {
        const ln = [...root.querySelectorAll('#result .ln')];
        const ld = isLd() ? { chan: String((S.ld && S.ld.block) || ''), homNay: ldDayN(), loi: Object.values((S.ld && S.ld.items) || {}).filter((x) => x && x.st === 'loi').length, cho: !!(S.ld && S.ld.idleAt) } : null;
        return {
          san: !!S.initDone,
          auto: AUTO(),
          chay: !!S.running,
          ban: !!S.busy,
          tb: String(S.runTb || (S.chainTb && S.chainTb.tb) || ''),
          buoc: chu(ln[ln.length - 1]).slice(0, 200),
          tin: boNut($('#evt')).slice(0, 300),
          nhac: chu($('#status')).slice(0, 300),
          can: window.__vtNeed || null,
          giu: [...S.autoHold.entries()].map(([tb, h]) => ({ tb, kind: h.kind, loi: h.loi || '', dung: !!(h.stop || h.hard || h.dlg) })),
          ld,
        };
      },
      bat() {
        window.__vtDungSau = false;
        window.__vtNeed = null;
        if (!AUTO()) toggleAuto();
        return AUTO();
      },
      tat() {
        if (AUTO()) toggleAuto();
        else if (S.running) S.stopReq = true;
        return !S.running;
      },
    };
  }
`;
const ket = s.lastIndexOf('\n})();');
if (ket < 0 || s.slice(ket).trim() !== '})();') throw new Error('không thấy chỗ kết thúc panel.js');
s = s.slice(0, ket) + '\n' + duoi + s.slice(ket + 1);

const dau = `// TỆP TẠO TỰ ĐỘNG từ panel.js ${ver} của tiện ích VBDLIS Điền Nhanh (node trang/tao-bang-dien.js) – đừng sửa tay.\n`;
new Function(dau + s); // sai cú pháp thì dừng
fs.writeFileSync(OUT, dau + s, 'utf8');
console.log(`đã tạo ${path.basename(OUT)} từ panel.js ${ver} (${Math.round(s.length / 1024)} KB)`);
