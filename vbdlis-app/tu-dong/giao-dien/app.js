'use strict';
// Bảng điều khiển VBDLIS Tự Động – nhận ảnh trạng thái từ máy chủ nội bộ (SSE) và gửi lệnh (POST kèm mã bí mật trong #).
// Trái: ba bước Dữ liệu → Cửa sổ Chrome → Chạy. Phải: câu trạng thái, bản đồ TB (mỗi TB một ô thửa), bảng TB, nhật ký. Bấm ô / dòng → ngăn chi tiết TB.
(() => {
  const MA = location.hash.slice(1);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ico = (ten) => `<svg aria-hidden="true"><use href="#i-${ten}"/></svg>`;
  // bước, vấn đề, nhật ký do bộ máy ghi kèm biểu tượng (⏳ 🤖 ⏸ ✓…) – bảng đã có màu trạng thái nên chỉ giữ chữ
  const boHinh = (s) => String(s == null ? '' : s).replace(/[⏳⏸✓\p{Emoji_Presentation}\uFE0F\u200D]+\s*/gu, '');
  const sach = (s) => boHinh(s).replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  let A = null; // ảnh trạng thái gần nhất
  let loc = 'tat-ca';   // lọc bảng TB theo trạng thái
  let locHoan = '';     // [app] 06.12-10: đang lọc Tạm hoãn → chỉ một nhóm lý do
  let locKt = '';       // lọc kiểm tra dữ liệu theo mức
  let locNk = 'het';
  let xem = '';         // TB đang mở ở ngăn chi tiết
  let trang = 'tong';
  let captchaDangDoi = false;

  // Chỉ bổ sung trạng thái CAPTCHA; không thay trạng thái công việc hoặc suy đoán đã xác thực.
  function captchaDong(c) {
    if (!c || typeof c !== 'object') return '';
    const lan = c.lastAttempt;
    const loi = c.error || (lan && lan.error);
    const xongLuc = lan && Date.parse(lan.completedAt || lan.at || '');
    const ganDay = !!lan && (!Number.isFinite(xongLuc) || Date.now() - xongLuc < 120000);
    if (!(Number(c.widgetCount) > 0) && !loi && !ganDay) return '';
    const dangKeo = ['analyzing', 'solving', 'dragging', 'running'].includes(c.phase);
    const ketQua = lan && lan.action && lan.action.siteOutcome;
    const thongDiep = typeof c.message === 'string' && c.message
      ? c.message : typeof loi?.message === 'string' ? loi.message
      : dangKeo ? 'Đang xử lý thanh kéo' : 'Chưa có xác nhận thành công từ trang';
    const mau = !dangKeo && (loi || ketQua?.status === 'rejected') ? ' captcha-can'
      : !dangKeo && c.phase === 'attempted' && ketQua?.status === 'accepted' ? ' captcha-xong' : '';
    const chiTiet = [thongDiep, loi?.code, loi?.message].filter((s) => typeof s === 'string' && s);
    return `<small class="captcha-tt${mau}" title="${esc([...new Set(chiTiet)].join(' · '))}">CAPTCHA: ${esc(thongDiep)}</small>`;
  }

  // trạng thái TB = bước của hồ sơ trên VBDLIS (app tính: lib/buoc.js) + Xong + Tạm hoãn
  const BUOC = { b1: 'Tiếp nhận', b2: 'Nhập đơn', b3: 'Chờ lãnh đạo', b4: 'Hoàn tất hồ sơ', b5: 'Trả kết quả' };
  const tt = (t) => (t.trangThai === 'xong' ? 'xong' : t.trangThai === 'kiem-tay' ? 'hoan' : 'b' + t.buocSo);
  const tenTt = (k) => (BUOC[k] ? `Bước ${k[1]} – ${BUOC[k]}` : { xong: 'Xong', hoan: 'Tạm hoãn' }[k]);
  // tình trạng kèm theo: luồng đang làm đúng TB này, hoặc TB đang vướng
  const PHU = { dang: 'Đang làm', 'cho-ban': 'Chờ bạn', 'cho-file': 'Chờ file', loi: 'Lỗi lúc chạy', 'bo-qua': 'Lỗi dữ liệu' };
  const phu = (t) => (t.trangThai !== 'dang' && PHU[t.trangThai] ? t.trangThai : A.luong.some((l) => l.chay && l.trangThai === 'dang-chay' && String(l.tb) === String(t.so)) ? 'dang' : '');
  const khop = (t, k) => k === 'tat-ca' || tt(t) === k || phu(t) === k;
  const muc = (k) => `<i class="t-${k}">${BUOC[k] ? k[1] : ''}</i>`;
  const nhanTt = (t) => {
    const k = tt(t);
    const p = phu(t);
    return `<span class="o-tt"><span class="tt">${muc(k)}${esc(tenTt(k))}${k === 'hoan' ? ` <small>ở bước ${esc(t.buocSo)}</small>` : ''}</span>${p ? `<em class="phu-tt g-${p}">${PHU[p]}</em>` : ''}</span>`;
  };
  const CON_VIEC = new Set(['chua', 'do-dang', 'dang', 'cho-ld', 'cho-ban', 'cho-file', 'loi']);
  const TT_LUONG = {
    'chua-mo': ['Chưa mở Chrome', ''], 'chua-dang-nhap': ['Chưa đăng nhập', 'vang'], 'san-sang': ['Sẵn sàng', 'xanh'], 'dang-chay': ['Đang chạy', 'dang'],
    'tam-dung': ['Tạm dừng', ''], 'cho-ban': ['Chờ bạn', 'vang'], loi: ['Lỗi', 'do'], dung: ['Đã dừng', ''],
  };
  const MUC = { 'loi-cung': 'Lỗi cứng', 'canh-bao': 'Cảnh báo', 'chuan-hoa': 'Đã chuẩn hoá' };

  // ---------------- vẽ: chỉ ghi khi nội dung đổi (ghi lại giữa lúc bạn đang bấm nút thì cú bấm mất) ----------------
  const daGhi = new WeakMap();
  const ghi = (el, html) => { if (daGhi.get(el) !== html) { daGhi.set(el, html); el.innerHTML = html; } };
  const chu = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  // danh sách có khóa: dòng nào đổi thì chỉ vẽ lại dòng đó; ds = [{ k, h, c: lớp, t: chú thích }]
  function veDs(hop, ds, the = 'div') {
    const cu = hop._ds || new Map();
    const moi = new Map();
    ds.forEach((x, i) => {
      const m = cu.get(x.k) || { el: document.createElement(the) };
      if (m.h !== x.h) { m.el.innerHTML = x.h; m.h = x.h; }
      if (m.c !== x.c) { m.el.className = x.c || ''; m.c = x.c; }
      if (m.t !== x.t) { m.el.title = x.t || ''; m.t = x.t; }
      m.el.dataset.k = x.k;
      if (hop.children[i] !== m.el) hop.insertBefore(m.el, hop.children[i] || null);
      moi.set(x.k, m);
    });
    while (hop.children.length > ds.length) hop.lastElementChild.remove();
    hop._ds = moi;
  }

  // ---------------- báo nhanh, hộp hỏi ----------------
  function bao(noiDung, loi = false) {
    const d = document.createElement('div');
    d.className = loi ? 'do' : '';
    d.innerHTML = ico(loi ? 'canh' : 'tich');
    d.append(noiDung);
    $('toasts').append(d);
    setTimeout(() => d.remove(), loi ? 8000 : 4000);
  }
  // → true khi bấm nút chính. thoi = '' : chỉ một nút
  function hoi(tieuDe, noiDung, { co = 'Được', thoi = 'Thôi' } = {}) {
    const h = $('hop');
    if (h.open) h.close('khong');
    h.querySelector('h2').textContent = tieuDe;
    h.querySelector('p').textContent = noiDung;
    const [a, b] = h.querySelectorAll('button');
    a.hidden = !thoi;
    a.textContent = thoi;
    b.textContent = co;
    h.returnValue = '';
    h.showModal();
    b.focus();
    return new Promise((xong) => h.addEventListener('close', () => xong(h.returnValue === 'co'), { once: true }));
  }
  async function lenh(l, them = {}) {
    try {
      const r = await fetch('/api/lenh', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ma': MA }, body: JSON.stringify({ lenh: l, ...them }) });
      const j = await r.json();
      if (!j.ok) {
        const s = j.loi || 'Lệnh lỗi';
        if (s.includes('\n') || s.length > 130) hoi('Chưa làm được', s, { co: 'Đã hiểu', thoi: '' });
        else bao(s, true);
      }
      return j;
    } catch (e) {
      bao('Không gửi được lệnh: ' + e.message, true);
      return { ok: false };
    }
  }

  // ---------------- trang ----------------
  function moTrang(t) {
    trang = t;
    for (const x of document.querySelectorAll('#tabs button')) x.setAttribute('aria-selected', String(x.dataset.tab === t));
    for (const s of document.querySelectorAll('section.trang')) s.classList.toggle('on', s.dataset.trang === t);
    if (A) ve();
    if (t === 'nhatky') $('nkDay').scrollTop = $('nkDay').scrollHeight;
  }
  $('nhanBan').addEventListener('click', () => moTrang('caidat'));
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) moTrang(b.dataset.tab); });
  $('tabs').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const ds = [...$('tabs').children];
    const b = ds[(ds.indexOf(document.activeElement) + d + ds.length) % ds.length];
    b.focus();
    moTrang(b.dataset.tab);
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-den]'); if (b) moTrang(b.dataset.den); });

  // ---------------- nút ----------------
  const gan = (id, l) => { $(id).onclick = () => lenh(l); };
  gan('nutMoLuong', 'moLuong');
  gan('nutXepCuaSo', 'xepCuaSo');
  // [app] 06.12-10: Xong việc thì… / Huỷ tắt máy
  $('chonKhiXong').onchange = async (e) => {
    const g = e.target.value;
    const j = await lenh('khiXong', { gia: g });
    if (j.ok) bao(g === 'tat' ? 'Xong việc: app đóng Chrome rồi tắt máy (có 60 giây để huỷ; chỉ cho lần này)' : g === 'dong' ? 'Xong việc: app đóng Chrome' : 'Xong việc: để nguyên');
  };
  $('nutHuyTatMay').onclick = async () => { const j = await lenh('huyTatMay'); if (j.ok) bao(j.huy ? 'Đã huỷ tắt máy' : 'Máy không còn hẹn tắt'); };
  $('nhomHoan').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || !A) return;
    if (b.dataset.nhom) { locHoan = locHoan === b.dataset.nhom ? '' : b.dataset.nhom; veTb(); return; }
    const k = b.dataset.lainhom;
    const g = (A.nhomHoan || {})[k];
    const ds = A.tb.filter((t) => tt(t) === 'hoan' && t.nhom === k).map((t) => String(t.so));
    if (!g || !g.lai || !ds.length) return;
    if (!(await hoi(`Làm tiếp ${ds.length} TB “${g.ten}”?`, `App bỏ tạm hoãn, làm tiếp từ chỗ dở (giữ phần đã làm).\n\nTB ${ds.slice(0, 30).join(', ')}${ds.length > 30 ? '…' : ''}`, { co: 'Làm tiếp' }))) return;
    const j = await lenh('datTrangThai', { so: ds.length > 1 ? ds : ds[0], trangThai: 'lam-tiep' });
    if (j.ok) bao(`${ds.length} TB: làm tiếp từ chỗ dở`);
  });
  // [app] 06.12-09: Đóng tất cả cửa sổ Chrome (trước khi tắt máy)
  $('nutDongHet').onclick = async () => {
    const chay = A.dieuKhien.dangChay;
    if (!(await hoi(chay ? 'Dừng rồi đóng tất cả Chrome?' : 'Đóng tất cả cửa sổ Chrome?', (chay ? 'App dừng an toàn: các luồng làm xong bước đang dở rồi dừng, sau đó đóng mọi cửa sổ Chrome.' : 'Đóng mọi cửa sổ Chrome của các luồng – dùng trước khi tắt máy.') + '\nLần sau bấm “Mở tất cả” để mở lại (có thể phải đăng nhập lại VBDLIS).', { co: chay ? 'Dừng và đóng' : 'Đóng tất cả' }))) return;
    const j = await lenh('dongChrome', A.dieuKhien.dangChay ? { dungTruoc: true } : {});
    if (j.ok) bao(j.cho ? 'Đang dừng an toàn – các luồng dừng hẳn thì app đóng Chrome' : j.dong ? `Đã đóng ${j.dong} cửa sổ Chrome` : 'Không có cửa sổ Chrome nào đang mở');
  };
  gan('nutChonFile', 'chonFile');
  gan('nutChonThuMuc', 'chonThuMuc');
  gan('nutChay', 'chay');
  let hienDung = 0; // lúc hàng Tạm dừng / Dừng hiện ra: bấm đúp “Chạy” thì cú thứ hai không rơi vào đây
  const vuaHien = () => Date.now() - hienDung < 700;
  $('nutDungAnToan').onclick = () => { if (!vuaHien()) lenh('dungAnToan'); };
  $('nutNapLai').onclick = async () => { const j = await lenh('napLai'); if (j.ok) bao('Đã đọc lại dữ liệu và thư mục TB'); };
  // − / + / gõ số; “+” = thêm rồi mở luôn cửa sổ để đăng nhập (đang chạy cũng thêm được, đăng nhập xong là vào làm cùng)
  $('nutBot').onclick = () => A && lenh('soLuong', { them: -1 });
  $('nutThem').onclick = () => A && lenh('soLuong', { them: 1, mo: true });
  $('soChrome').onchange = (e) => { const n = parseInt(e.target.value, 10); e.target.blur(); if (n && A) lenh('soLuong', { n, mo: false }); };
  $('chonDonVi').onclick = (e) => { const b = e.target.closest('button[data-k]'); if (b && A && b.dataset.k !== A.donVi) { dongNgan(); lenh('doiDonVi', { donVi: b.dataset.k }); } };
  $('nutTienDo').onclick = async () => { const j = await lenh('napTienDo'); if (j.ok && !j.huy) bao(`Đã nạp tiến độ ${j.tb} TB, ${j.mau} mẫu tab Trường`); };
  $('nutXuat').onclick = async () => { const j = await lenh('xuatKetQua'); if (j.ok) bao('Đã ghi ' + j.file); };

  // ---------------- khôi phục tiến độ từ bản sao lưu ----------------
  const LOAI_SL = { gio: 'tự lưu', truoc: 'trước lần khôi phục', giu: 'giữ riêng' };
  const demTt = (d) => ['xong', 'b5', 'b4', 'b3', 'b2', 'b1', 'hoan'].filter((k) => d && d[k]).map((k) => `${k === 'xong' ? 'Xong' : k === 'hoan' ? 'Tạm hoãn' : 'Bước ' + k[1]} ${d[k]}`).join(' · ') || 'chưa có TB nào';
  let slDs = [];
  const slCap = () => {
    const r = $('dsSaoLuu').querySelector('input:checked');
    const b = r && slDs.find((x) => x.ten === r.value);
    const n = $('nutKpLam');
    for (const l of $('dsSaoLuu').querySelectorAll('.sl')) l.classList.toggle('chon', !!l.querySelector('input:checked'));
    if (!b) { chu($('slTom'), slDs.length ? 'Chọn một bản ở trên.' : ''); n.disabled = true; chu(n, 'Khôi phục'); return; }
    const tien = $('slChiTien').checked;
    const k = tien ? b.tien : b.het;
    const giu = k.giu ? ` Giữ nguyên ${k.giu} TB: bản này còn ở Bước 1 mà bây giờ đã qua tiếp nhận (trả về Bước 1 thì app tiếp nhận lại, trùng hồ sơ).` : '';
    const lui = tien && b.tien.lui ? ` Bỏ qua ${b.tien.lui} TB bây giờ đã đi xa hơn.` : '';
    chu($('slTom'), k.doi ? `Đổi ${k.doi} TB về như lúc ${b.luc}.${giu}${lui} Tiến độ bây giờ được giữ thành một bản riêng, muốn quay lại thì chọn bản đó.` : `Bản này không có TB nào để đổi.${giu}${lui}`);
    n.disabled = !k.doi;
    chu(n, k.doi ? `Khôi phục ${k.doi} TB` : 'Khôi phục');
  };
  $('nutKhoiPhuc').onclick = async () => {
    const j = await lenh('dsSaoLuu');
    if (!j.ok) return;
    slDs = j.ds || [];
    chu($('slHien'), demTt(j.hien) + (j.coDot ? '' : ' (chưa nạp đợt: tính mọi TB)'));
    $('dsSaoLuu').innerHTML = slDs.length
      ? slDs.map((b) => `<label class="sl"><input type="radio" name="sl" value="${esc(b.ten)}"><span class="sl-luc">${esc(b.luc)}</span><span class="sl-loai ${esc(b.loai)}">${esc(LOAI_SL[b.loai] || '')}</span><span class="sl-dem">${esc(demTt(b.dem))}</span><span class="sl-khac">${b.het.doi ? `khác ${b.het.doi} TB` : 'giống bây giờ'}</span></label>`).join('')
      : '<p class="nho">Chưa có bản sao lưu nào (app giữ 10 phút một bản khi tiến độ thay đổi).</p>';
    slCap();
    const h = $('hopSaoLuu');
    h.returnValue = '';
    h.showModal();
    h.addEventListener('close', async () => {
      const r = $('dsSaoLuu').querySelector('input:checked');
      if (h.returnValue !== 'co' || !r) return;
      const k = await lenh('khoiPhuc', { ten: r.value, chiTien: $('slChiTien').checked });
      if (k.ok) bao(`Đã khôi phục ${k.doi} TB về như lúc ${k.luc}${k.giu ? `, giữ nguyên ${k.giu} TB đã qua tiếp nhận` : ''}`);
    }, { once: true });
  };
  // ---------------- [app] 04.12-20 hộp “Chọn thư mục đợt” (bạn: “phần chọn thư mục đợt nó to, nó rõ, và nó dễ dàng”) ----------------
  // các đợt có sẵn (D:\data, Downloads\data, nơi chứa đợt đang làm) mỗi đợt một ô to, bấm một lần là nạp; không có thì hộp chọn thư mục của Windows (kiểu mới)
  const ngayGio = (ms) => { if (!ms) return ''; const t = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${p(t.getDate())}/${p(t.getMonth() + 1)} ${p(t.getHours())}:${p(t.getMinutes())}`; };
  function capHopDot() {
    const chay = !!(A && A.dieuKhien.dangChay);
    $('dotKhoa2').hidden = !chay;
    for (const b of $('dsDot').querySelectorAll('button.dot')) b.disabled = chay && !b.classList.contains('dang');
    $('nutTimDot').disabled = chay;
  }
  async function moHopDot() {
    const h = $('hopDot');
    $('dsDot').innerHTML = '<p class="nho">Đang tìm các thư mục đợt…</p>';
    capHopDot();
    if (!h.open) h.showModal();
    const j = await lenh('dsDot');
    if (!j.ok) { $('dsDot').innerHTML = ''; return; }
    const dv = A ? A.donVi : '';
    const mot = (x) => `<button type="button" class="dot${x.dang ? ' dang' : ''}${x.dv !== dv && !x.dang ? ' khac' : ''}" data-dot="${esc(x.duong)}" title="${esc(x.duong)}"${x.dang ? ' aria-current="true"' : ''}>` +
      `${ico('thumuc')}<span class="dot-ten"><b>${esc(x.ten)}${x.dang ? '<i class="dot-nhan">Đang làm</i>' : ''}</b>` +
      `<small>${esc([x.goc, ngayGio(x.luc), x.file + (x.dinh ? ' + dinh-file' : '')].filter(Boolean).join(' · '))}</small></span>` +
      `<span class="dot-so">${x.tb != null ? `<b>${x.tb}</b>TB` : ''}</span></button>`;
    const cua = j.ds.filter((x) => x.dang || x.dv === dv);
    const khac = j.ds.filter((x) => !x.dang && x.dv !== dv);
    $('dsDot').innerHTML = (cua.map(mot).join('') || `<p class="nho">Không thấy thư mục đợt nào của ${esc(A ? A.tenDonVi : '')} trong ${esc((j.goc || []).join(', ') || 'D:\\data')}. Bấm “Tìm thư mục khác trên máy…”.</p>`) +
      (khac.length ? `<h3 class="dot-nhom">Đợt mang tên đơn vị khác (${khac.length})</h3>${khac.map(mot).join('')}` : '');
    capHopDot();
    const dau = $('dsDot').querySelector('button.dot:not(.dang):not(:disabled)');
    if (dau && h.open) dau.focus();
  }
  const xongDot = (j) => {
    if (!j.ok || j.huy) return false;
    if ($('hopDot').open) $('hopDot').close();
    bao(`Đã nạp đợt “${j.ten}” – ${j.tb} TB${j.len ? ` (bạn chọn thư mục con “${j.len}”, app dùng thư mục đợt chứa nó)` : ''}`);
    return true;
  };
  $('nutChonDot').onclick = moHopDot;
  $('nutMoDot').onclick = () => lenh('moDot');
  $('dsDot').onclick = async (e) => {
    const b = e.target.closest('button.dot');
    if (!b || b.disabled) return;
    if (b.classList.contains('dang')) { $('hopDot').close(); return; }
    // đợt mang tên “ĐÃ CÓ trên VBDLIS”: hồ sơ đã có trên VBDLIS – hỏi lại trước khi nạp (chạy nhầm từ bước 1 là tiếp nhận trùng)
    const ten = b.querySelector('.dot-ten b').textContent;
    if (/đã có trên vbdlis/i.test(ten) && !(await hoi(`Nạp đợt “${ten}”?`, 'Tên đợt ghi “ĐÃ CÓ trên VBDLIS”: hồ sơ của các TB này đã có trên VBDLIS.\n\nNạp chỉ đọc dữ liệu, chưa chạy. Trước khi bấm Chạy, TB nào đã có hồ sơ phải ở đúng bước của nó – TB còn ở Bước 1 thì app TIẾP NHẬN MỚI (trùng hồ sơ).', { co: 'Vẫn nạp' }))) return;
    for (const x of $('dsDot').querySelectorAll('button.dot')) x.disabled = true;
    b.classList.add('dang-nap');
    const j = await lenh('chonDot', { thuMuc: b.dataset.dot });
    b.classList.remove('dang-nap');
    if (!xongDot(j)) capHopDot();
  };
  $('nutTimDot').onclick = async () => {
    const b = $('nutTimDot');
    const c = b.querySelector('span');
    b.disabled = true;
    c.textContent = 'Đang mở hộp chọn thư mục của Windows…';
    const j = await lenh('chonDot');
    c.textContent = 'Tìm thư mục khác trên máy…';
    capHopDot();
    xongDot(j);
  };
  $('dsSaoLuu').onchange = slCap;
  $('slChiTien').onchange = slCap;
  $('nutTamDung').onclick = () => { if (A && !vuaHien()) lenh(A.dieuKhien.tamDung ? 'tiepTuc' : 'tamDung'); };
  $('oXacNhan').onchange = (e) => { lenh('datXacNhan', { bat: e.target.checked }); e.target.blur(); };
  $('oCaptchaTuDong').onchange = async (e) => {
    const o = e.target;
    if (!A || captchaDangDoi) return;
    const bat = !!o.checked;
    captchaDangDoi = true;
    o.disabled = true;
    o.blur();
    const j = await lenh('datCaptchaTuDong', { bat });
    captchaDangDoi = false;
    o.disabled = false;
    if (j.ok) {
      A.captchaTuDong = bat;
      A.caiDat.captchaTuDong = bat ? '1' : '0';
      $('formCaiDat').elements.captchaTuDong.value = bat ? '1' : '0';
      bao(bat ? 'Đã bật tự giải CAPTCHA kéo cho các luồng đang chạy' : 'Đã tắt tự giải CAPTCHA kéo');
    }
    o.checked = !!A.captchaTuDong;
  };
  $('nutThoat').onclick = async () => { if (await hoi('Thoát app?', 'Các luồng đang chạy sẽ dừng ngay. Cửa sổ Chrome của các luồng vẫn mở, giữ đăng nhập.', { co: 'Thoát app' })) lenh('thoat'); };
  $('nutCapNhat').onclick = () => lenh('capNhatNgay');
  $('nutKiemGh').onclick = async () => { // [app] 06.12-14
    $('nutKiemGh').disabled = true;
    const j = await lenh('kiemGithub');
    if (j.ok && j.tin) bao(j.tin);
    $('nutKiemGh').disabled = !!(A && A.github && A.github.dang);
  };
  $('nutDaKiem').onclick = async () => {
    if (await hoi('Đã kiểm từng TB chưa?', 'TB nào đã tiếp nhận trên VBDLIS thì phải được đổi sang đúng bước của nó, hoặc Xong / Tạm hoãn.\n\nTB còn ở Bước 1 sẽ được TIẾP NHẬN MỚI khi bấm Chạy.', { co: 'Đã kiểm, cho chạy', thoi: 'Chưa, xem lại' })) lenh('tienDoDaKiem');
  };
  $('choBan').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tl]');
    if (b) lenh('xacNhan', { ten: b.dataset.ten, id: b.dataset.id, tl: b.dataset.tl });
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('button[data-luong]'); if (b) lenh('hienLuong', { ten: b.dataset.luong }); });
  $('timTb').oninput = () => A && veTb();
  $('timNk').oninput = () => A && veNhatKy();
  $('locNk').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    locNk = b.dataset.nk;
    for (const x of $('locNk').children) x.setAttribute('aria-pressed', String(x === b));
    veNhatKy();
  };

  let suaCd = false; // đang sửa cài đặt, chưa lưu → không ghi đè
  $('formCaiDat').oninput = () => { suaCd = true; };
  // [app] 06.12-11 mật khẩu tự đăng nhập: lưu riêng từng ô (lưu được cả lúc đang chạy), app không gửi mật khẩu về bảng – ô luôn trống sau khi lưu
  const oMk = { cv: $('mkCv'), ld: $('mkLd') };
  const luuMk = async (vt, xoa) => {
    const o = oMk[vt];
    const mk = xoa ? '' : o.value;
    if (!xoa && !mk) { bao('Gõ mật khẩu trước rồi bấm Lưu', true); o.focus(); return; }
    if (xoa && !(await hoi(`Xoá mật khẩu ${vt === 'ld' ? 'lãnh đạo' : 'chuyên viên'}?`, 'App thôi tự đăng nhập tài khoản này; VBDLIS đăng xuất thì bạn đăng nhập tay.', { co: 'Xoá' }))) return;
    const j = await lenh('luuMatKhau', { vaiTro: vt, mk });
    if (j.ok) { o.value = ''; bao(xoa ? 'Đã xoá mật khẩu' : 'Đã lưu mật khẩu (mã hoá)'); }
  };
  for (const [vt, o] of Object.entries(oMk)) {
    o.addEventListener('input', (e) => e.stopPropagation()); // gõ mật khẩu không tính là đang sửa cài đặt
    o.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); luuMk(vt); } });
  }
  $('formCaiDat').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-luumk], button[data-xoamk]');
    if (b) luuMk(b.dataset.luumk || b.dataset.xoamk, !!b.dataset.xoamk);
  });
  $('formCaiDat').onsubmit = async (e) => {
    e.preventDefault();
    const j = await lenh('caiDat', { caiDat: Object.fromEntries(new FormData(e.target).entries()) });
    if (j.ok) { suaCd = false; bao('Đã lưu cài đặt'); }
  };

  // ---------------- menu ----------------
  const menu = $('menu');
  let menuXong = null;
  // muc = [[giá trị, biểu tượng, chữ, chú thích]]
  function moMenu(x, y, muc, chon) {
    menu.innerHTML = muc.map(([v, i, t, c]) => `<button role="menuitem" data-v="${esc(v)}">${ico(i)}<span>${esc(t)}${c ? `<small>${esc(c)}</small>` : ''}</span></button>`).join('');
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
    menuXong = chon;
    menu.firstElementChild.focus();
  }
  menu.onclick = (e) => { const b = e.target.closest('button'); if (b) { menu.hidden = true; menuXong(b.dataset.v); } };
  menu.onkeydown = (e) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    const ds = [...menu.children];
    if (d) { e.preventDefault(); ds[(ds.indexOf(document.activeElement) + d + ds.length) % ds.length].focus(); }
  };
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('hop').open) return;
    if (!menu.hidden) menu.hidden = true;
    else dongNgan();
  });

  // ---------------- việc với một TB ----------------
  const timTb = (so) => A && A.tb.find((t) => String(t.so) === String(so));
  const CHU_BUOC = { b1: 'Xóa lịch sử, tiếp nhận lại từ đầu', b2: 'Mở hồ sơ theo Số biên nhận, nhập đơn', b3: 'Đã chuyển lãnh đạo, chờ trả về', b4: 'Lãnh đạo đã trả về, làm 5 tác vụ', b5: 'Đã chuyển Trả kết quả, còn Trả hồ sơ' };
  // ds: các TB sẽ đổi (một TB, hoặc cả loạt TB đã tích – mục “Đổi cả … TB đã tích” ở cuối menu)
  const viecTb = (ds) => {
    const t = ds.length === 1 ? timTb(ds[0]) || {} : {};
    const nay = ds.length === 1 ? tt(t) : '';
    return [
      ...(ds.length > 1 || ['kiem-tay', 'cho-file', 'loi'].includes(t.trangThai) ? [['lam-tiep', 'chay', 'Làm tiếp', 'Bỏ tạm hoãn, giữ phần đã làm']] : []),
      ...Object.keys(BUOC).map((k) => [k, k === nay ? 'tich' : 'trong', tenTt(k), CHU_BUOC[k]]),
      ['b4moi', 'trong', 'Bước 4 – làm lại', 'Xóa lịch sử bước 4 (giữ Số biên nhận, bước 1–3), mở lại Nhập đăng ký, làm lại cả 5 tác vụ'],
      ['xong', nay === 'xong' ? 'tich' : 'trong', 'Xong'],
      ['kiem-tay', nay === 'hoan' ? 'tich' : 'trong', 'Tạm hoãn', 'App không chạy TB này'],
      ...(t.anh ? [['anh', 'anh', 'Xem ảnh lúc lỗi']] : []),
    ];
  };
  async function lamTb(ds, v) {
    if (v === 'xem') return moNgan(ds[0]);
    if (v === 'anh') return lenh('xemAnh', { so: ds[0] });
    const ai = ds.length > 1 ? `${ds.length} TB đã tích` : `TB ${ds[0]}`;
    const ten = v === 'lam-tiep' ? 'làm tiếp từ chỗ dở' : v === 'b4moi' ? 'Bước 4 – làm lại (xóa lịch sử bước 4)' : tenTt(v === 'kiem-tay' ? 'hoan' : v);
    if (v === 'b1' && !(await hoi(`Đưa ${ai} về Bước 1?`, 'App xóa lịch sử và TIẾP NHẬN MỚI. Hồ sơ đã có trên VBDLIS thì sẽ bị trùng: hồ sơ đang có thì chọn đúng bước của nó.', { co: 'Tiếp nhận lại từ đầu' }))) return null;
    if (v === 'b4moi' && ds.length === 1 && !(await hoi(`Xóa lịch sử bước 4 của ${ai}?`, 'App bỏ mọi dấu bước 4 (Kết ISO, Không giải quyết, lỗi, lần xóa dòng…), mở lại “Nhập đăng ký” rồi làm lại cả 5 tác vụ. Số biên nhận và phần bước 1–3 giữ nguyên.', { co: 'Làm lại bước 4' }))) return null;
    if (v !== 'b1' && ds.length > 1 && !(await hoi(`Đổi ${ai}?`, `Đổi sang: ${ten}.\n\nTB ${ds.slice(0, 30).join(', ')}${ds.length > 30 ? '…' : ''}`, { co: 'Đổi' }))) return null;
    const j = await lenh('datTrangThai', { so: ds.length > 1 ? ds : ds[0], trangThai: v });
    if (j.ok) bao(j.cho ? `${ai}: ${ten} – luồng đang làm TB này, dừng TB ở chỗ kiểm tra kế tiếp rồi đổi (vài giây)` : `${ai}: ${ten}`);
    return j;
  }
  // [app] 04.12-38 (bạn 04/12 17:2x: “tôi chuột phải vào 1 cái này mà nó đổi cho cả 7 cái”): bấm phải / ⋯ một TB = chỉ TB đó. Đổi cả loạt TB đã tích
  // là một mục riêng ở cuối menu (mở menu thứ hai, hỏi lại trước khi đổi)
  const menuTb = (so, x, y) => {
    const c = (A.chon || []).map(String);
    const mot = [String(so)];
    const loat = c.length > 1 && c.includes(String(so)) ? [['loat', 'trong', `Đổi cả ${c.length} TB đã tích…`, 'Mở danh sách việc cho cả loạt TB đã tích']] : [];
    moMenu(x, y, [['xem', 'file', `Xem chi tiết TB ${so}`], ...viecTb(mot), ...loat], (v) => {
      if (v === 'loat') return moMenu(x, y, [['', 'trong', `Đổi ${c.length} TB đã tích`], ...viecTb(c)], (v2) => v2 && lamTb(c, v2));
      return v && lamTb(mot, v);
    });
  };

  // bảng TB: ô tích (Shift + bấm = cả dãy) · nút ⋯ / bấm phải = việc · chỗ khác = chi tiết
  const than = $('bangTb').tBodies[0];
  let chonCuoi = '';
  const dsHien = () => [...than.rows].map((r) => r.dataset.k);
  const dangKhoa = () => { if (A.dieuKhien.dangChay) bao('Đang chạy – dừng trước rồi đổi TB đã chọn', true); return A.dieuKhien.dangChay; };
  than.addEventListener('click', (e) => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    const so = tr.dataset.k;
    const nut = e.target.closest('button');
    if (nut) { const r = nut.getBoundingClientRect(); menuTb(so, r.right - 268, r.bottom + 4); return; }
    if (!e.target.closest('td.o')) { if (!String(getSelection())) moNgan(so); return; }
    e.preventDefault(); // dấu tích vẽ theo app, không theo cú bấm
    if (dangKhoa()) return;
    const bat = !(A.chon || []).includes(so);
    const hien = dsHien();
    const i = hien.indexOf(chonCuoi);
    const k = hien.indexOf(so);
    const ds = e.shiftKey && i >= 0 ? hien.slice(Math.min(i, k), Math.max(i, k) + 1) : [so];
    chonCuoi = so;
    lenh('chonTb', bat ? { them: ds } : { bot: ds });
  });
  than.addEventListener('contextmenu', (e) => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    e.preventDefault();
    menuTb(tr.dataset.k, e.clientX, e.clientY);
  });
  than.addEventListener('mousedown', (e) => { if (e.shiftKey) e.preventDefault(); }); // Shift + bấm không bôi đen chữ
  $('chonHet').onclick = (e) => {
    e.preventDefault();
    if (!A || dangKhoa()) return;
    const hien = dsHien();
    const het = hien.length && hien.every((s) => (A.chon || []).includes(s));
    lenh('chonTb', het ? { bot: hien } : { them: hien });
  };
  $('dongChon').addEventListener('click', (e) => { if (e.target.closest('button')) lenh('chonTb', { bo: true }); });
  $('locTb').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    loc = b.dataset.k === loc ? 'tat-ca' : b.dataset.k;
    veTb();
  });
  $('bangChiTiet').tBodies[0].addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (tr && !String(getSelection())) moNgan(tr.dataset.k); });
  $('locKt').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { locKt = b.dataset.k === locKt ? '' : b.dataset.k; veKiemTra(); } });
  $('dsKt').addEventListener('click', (e) => { const b = e.target.closest('button[data-so]'); if (b) moNgan(b.dataset.so); });
  $('dsPhien').addEventListener('click', (e) => {
    // [app] 06.12-09: nút × – đóng hẳn cửa sổ Chrome của luồng
    const dc = e.target.closest('button[data-dongcs]');
    if (dc) {
      lenh('dongChrome', { ten: dc.dataset.dongcs }).then((j) => j && j.ok && bao(j.dong ? `Đã đóng Chrome ${dc.dataset.dongcs}` : `Chrome ${dc.dataset.dongcs} không mở`));
      return;
    }
    // [app] 04.12-15: nút Tắt / Tiếp tục của từng phiên
    const nb = e.target.closest('button[data-nghi]');
    if (nb) {
      lenh('nghiLuong', { ten: nb.dataset.nghi }).then((j) => j && j.ok && bao(`${nb.dataset.nghi}: ${j.nghi ? 'đã tắt – luồng dừng ở thao tác kế tiếp' : 'chạy tiếp'}`));
      return;
    }
    const b = e.target.closest('button[data-vaitro]');
    if (!b) return;
    const r = b.getBoundingClientRect();
    const ten = b.dataset.vaitro;
    const ten0 = (A.luong.find((l) => l.ten === ten) || {}).vaiTro;
    moMenu(r.left, r.bottom + 4, [['cv', ten0 === 'cv' ? 'tich' : 'trong', `${ten} là Chuyên viên`, 'Tiếp nhận, nhập đơn, đính file'], ['ld', ten0 === 'ld' ? 'tich' : 'trong', `${ten} là Lãnh đạo`, 'Đăng nhập tài khoản lãnh đạo, tự ký duyệt mọi hồ sơ ở bước 3 rồi chuyển bước 4']],
      (v) => lenh('vaiTroLuong', { ten, vaiTro: v }));
  });

  // ---------------- ngăn chi tiết ----------------
  let nganTb = null;  // dữ liệu gốc của TB đang xem
  let nganTai = [];   // [app] 04.12-2: file nào đã tải lên VBDLIS (lệnh xemTb → tai)
  let nganSig = '';
  const sigTb = (so) => JSON.stringify((A.chiTiet || []).find((t) => String(t.so) === so) || '') + ((timTb(so) || {}).soBienNhan || '');
  async function moNgan(so) {
    so = String(so);
    if (!timTb(so)) return;
    if (xem !== so) nganTb = null;
    xem = so;
    nganSig = sigTb(so);
    veTb();
    const j = await lenh('xemTb', { so });
    if (xem !== so) return;
    nganTb = j.ok ? j.tb : null;
    nganTai = (j.ok && j.tai) || [];
    veNgan();
  }
  function dongNgan() {
    if (!xem) return;
    xem = '';
    $('ngan').hidden = true;
    if (A) veTb();
  }
  $('ngan').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.dong) dongNgan();
    else if (b.dataset.chep) navigator.clipboard.writeText(b.dataset.chep).then(() => bao('Đã chép ' + b.dataset.chep), () => bao('Không chép được', true));
    else if (b.dataset.doi) { const r = b.getBoundingClientRect(); const so = xem; moMenu(r.left, r.top - 420, viecTb([so]), (v) => lamTb([so], v)); }
    else if (b.dataset.v) lamTb([xem], b.dataset.v);
  });
  const soVn = (s) => String(s == null ? '' : s).replace('.', ',');
  const LOAI = { don: 'Đơn đăng ký', tbxn: 'TBXN', tb: 'Thông báo', gt: 'Giấy tờ' };
  // [app] 04.12-2 (bạn 04/12: “tôi muốn xem file đã tải lên app hay chưa”): nhãn trạng thái tải lên của từng file
  const gioNgay = (ms) => {
    const t = new Date(ms);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(t.getHours())}:${p(t.getMinutes())} ${p(t.getDate())}/${p(t.getMonth() + 1)}`;
  };
  function taiNhan(f) {
    if (!f) return '';
    const dong = f.dong && f.dong.length ? ` – dòng ${f.dong.join(', ')}` : '';
    if (f.da === 'luu' && f.suy) return `<em class="tai tai-luu">✓ đã đính (giấy tờ bước 4 đã lưu lúc ${esc(gioNgay(f.luc))})</em>`;
    if (f.da === 'luu') return `<em class="tai tai-luu">✓ đã tải lên VBDLIS lúc ${esc(gioNgay(f.luc))}, đã lưu${esc(dong)}</em>`;
    if (f.da === 'tai') return `<em class="tai tai-do">↑ đã tải lên lúc ${esc(gioNgay(f.luc))}${esc(dong)} – chưa lưu</em>`;
    if (f.vuong) return `<em class="tai tai-do">○ chưa tải lên – ${esc(f.vuong)}</em>`; // [app] 04.12-11
    return '<em class="tai tai-chua">○ chưa tải lên</em>';
  }
  function nguoi(p) {
    if (!p || !p.hoTen) return '<p class="nho">Chưa có trong dữ liệu</p>';
    const dong = [['Họ tên', p.hoTen], ['Năm sinh', [p.namSinh, p.gioiTinh].filter(Boolean).join(', ')], [p.loaiGiayTo || 'Số giấy tờ', p.soGiayTo], ['Địa chỉ', p.diaChi]];
    return `<dl class="nguoi">${dong.filter((d) => d[1]).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  }
  function veNgan() {
    const t = xem && timTb(xem);
    $('ngan').hidden = !t;
    if (!t) { xem = ''; return; }
    if (nganSig !== sigTb(xem)) { moNgan(xem); return; } // dữ liệu vừa đổi (nạp lại file, có số biên nhận) → đọc lại
    const d = nganTb;
    const cung = d && d.nguoiNop && d.chu && d.chu.length === 1 && d.chu[0].hoTen === d.nguoiNop.hoTen && d.chu[0].soGiayTo === d.nguoiNop.soGiayTo;
    const ruot = !d ? '' : `<h3>${cung ? 'Người nộp, cũng là chủ' : 'Người nộp'}</h3>${nguoi(cung ? d.chu[0] : d.nguoiNop)}` +
      (cung ? '' : `<h3>Chủ (${(d.chu || []).length})</h3>${(d.chu || []).map(nguoi).join('')}`) +
      `<h3>Thửa đất (${(d.thua || []).length})</h3><table class="thua"><thead><tr><th>Tờ</th><th>Thửa</th><th class="ph">Diện tích</th><th>Loại đất</th><th>Nguồn gốc, thời hạn</th></tr></thead><tbody>` +
      (d.thua || []).map((x) => `<tr><td>${esc(x.soTo)}</td><td>${esc(x.soThua)}</td><td class="ph">${esc(soVn(x.dienTich))} m²</td><td>${esc(x.mdsd)}</td><td>${esc(x.nguonGoc)}<small>${esc(x.thoiHan)}</small></td></tr>`).join('') + '</tbody></table>' +
      `<h3>File (${(d.file || []).length})${nganTai.length ? ` · đã tải lên VBDLIS ${nganTai.filter((f) => f.da !== 'chua').length}/${nganTai.length}` : ''}</h3>` + ((d.file || []).length
        ? `<ul class="ds-file">${d.file.map((f) => `<li>${ico('file')}<span>${esc(f.ten)}<small> ${esc(LOAI[f.kind || f.loai] || '')}</small>${taiNhan(nganTai.find((y) => y.ten === f.ten))}</span><small>${Math.max(1, Math.round((f.size || 0) / 1024)).toLocaleString('vi-VN')} KB</small></li>`).join('')}</ul>`
        : `<p class="nho">${esc(d.choFile || 'Chưa có file nào của TB này trong thư mục. Thêm file rồi bấm Nạp lại.')}</p>`) +
      `${d.ghiChu ? `<h3>Ghi chú</h3><p>${esc(d.ghiChu)}</p>` : ''}<details><summary>Dữ liệu gốc</summary><pre>${esc(JSON.stringify(d, null, 2))}</pre></details>`;
    ghi($('ngan'), `<header><div><h2>TB ${esc(t.so)} ${nhanTt(t)}</h2>` +
      (t.soBienNhan ? `<span class="sbn">${esc(t.soBienNhan)}</span> <button class="nut chu" data-chep="${esc(t.soBienNhan)}">Chép</button>` : '<span class="nho">Chưa có số biên nhận</span>') +
      `</div><button class="nut vuong" data-dong="1" aria-label="Đóng" title="Đóng (Esc)">${ico('dong')}</button></header><div class="ruot">` +
      (t.vanDe ? `<p class="van-de${['loi', 'bo-qua'].includes(t.trangThai) ? ' do' : ''}">${esc(sach(t.vanDe))}</p>` : '') +
      `<h3>Tiến độ</h3><dl><dt>Việc đang dở</dt><dd>${esc(sach(t.buoc) || '—')}</dd><dt>Luồng</dt><dd>${esc(t.luong || '—')}</dd><dt>Lúc</dt><dd>${esc(t.luc || '—')}</dd>${t.canhBao ? `<dt>Kiểm tra</dt><dd>${nghiaKt(t.canhBao, t.so).map(esc).join('<br>')}</dd>` : ''}</dl>${ruot}</div>` +
      `<footer><button class="nut" data-doi="1">${ico('cham3')}Đổi trạng thái</button>${viecTb([xem]).filter(([v]) => v === 'lam-tiep' || v === 'anh').map(([v, i, c, m]) => `<button class="nut" data-v="${v}" title="${esc(m || '')}">${ico(i)}${esc(c)}</button>`).join('')}</footer>`);
  }

  // ---------------- vẽ từng phần ----------------
  const dem = (tt) => A.tb.reduce((n, t) => n + (t.trangThai === tt), 0);
  const thoiLuong = (ms) => {
    if (!ms || ms < 0) return '0 phút';
    const p = Math.round(ms / 60000);
    return p >= 60 ? `${Math.floor(p / 60)} giờ ${p % 60} phút` : `${p} phút`;
  };
  const tenCuoi = (p) => String(p || '').split(/[\\/]/).filter(Boolean).pop() || '';
  const gioGon = (luc) => {
    const m = /^(\d\d\/\d\d)\/(\d{4}) (\d\d:\d\d)/.exec(luc || '');
    if (!m) return luc || '';
    const d = new Date();
    const nay = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    return `${m[1]}/${m[2]}` === nay ? m[3] : `${m[1]} ${m[3]}`;
  };
  const MO_ROI = new Set(['san-sang', 'dang-chay', 'cho-ban', 'tam-dung']);

  function veDau() {
    const that = A.cheDo === 'that';
    chu($('nhanCheDo'), that ? 'Thật: VBDLIS' : 'Thử: trang giả lập');
    $('nhanCheDo').className = 'che-do' + (that ? '' : ' thu');
    $('nhanCheDo').title = that ? 'App bấm thật các nút trên VBDLIS' : 'App chạy trên trang giả lập ở máy này, không đụng VBDLIS';
    veDs($('chonDonVi'), (A.cacDonVi || []).map((d) => ({ k: d.ma, h: esc(d.ten) })), 'button');
    for (const b of $('chonDonVi').children) { b.setAttribute('aria-pressed', String(b.dataset.k === A.donVi)); b.disabled = A.dieuKhien.dangChay; }
    for (const x of document.querySelectorAll('.ten-dv')) chu(x, A.tenDonVi || '');
    const th = A.duLieu.tongHop || {};
    const nKt = (th.loiCung || 0) + (th.canhBao || 0);
    $('demKt').hidden = !nKt;
    chu($('demKt'), String(nKt));
    $('demKt').classList.toggle('do', !!th.loiCung);
    document.title = `VBDLIS Tự Động${A.ban ? ' ' + A.ban : ''} – ${A.tenDonVi || ''}`;
  }

  function veBuoc() {
    const d = A.dieuKhien;
    const b1 = A.tb.length > 0;
    const b2 = A.luong.some((l) => MO_ROI.has(l.trangThai));
    const chon = A.chon || [];
    const conViec = A.tb.some((t) => CON_VIEC.has(t.trangThai) && (!chon.length || chon.includes(String(t.so))));
    const toi = d.dangChay ? 0 : !b1 ? 1 : !conViec ? 0 : !b2 ? 2 : 3; // bước nên làm tiếp
    $('buoc3').classList.toggle('dang', !!d.dangChay);
    [b1, b2, false].forEach((x, i) => {
      const el = $('buoc' + (i + 1));
      el.classList.toggle('xong', x && toi !== i + 1);
      el.classList.toggle('toi', toi === i + 1);
      ghi(el.querySelector('.so'), x && toi !== i + 1 ? ico('tich') : String(i + 1));
    });
    // 1 Dữ liệu
    const nguon = (id, p, chua) => { const s = $(id); chu(s, p ? tenCuoi(p) : chua); s.title = p || ''; s.classList.toggle('chua', !p); };
    nguon('fileDuLieu', A.duLieu.file, 'Chưa chọn file dữ liệu');
    nguon('thuMucFile', A.duLieu.thuMucFile, 'Chưa chọn thư mục TB');
    chu($('nutChonFile'), A.duLieu.file ? 'Đổi' : 'Chọn file');
    chu($('nutChonThuMuc'), A.duLieu.thuMucFile ? 'Đổi' : 'Chọn thư mục');
    // [app] 04.12-20 thẻ “Đợt đang làm”
    const dot = A.duLieu.dot || '';
    chu($('nhanDot'), dot ? 'Đợt đang làm' : 'Bắt đầu ở đây');
    chu($('tenDot'), dot ? tenCuoi(dot) : 'Chưa chọn thư mục đợt');
    $('tenDot').classList.toggle('chua', !dot);
    chu($('moTaDot'), !dot ? 'Bấm vào đây, chọn thư mục đợt có du-lieu.csv' : [b1 ? `${A.tb.length} TB` : 'chưa đọc được TB nào', tenCuoi(A.duLieu.file), A.duLieu.thuMucFile && A.duLieu.thuMucFile !== dot ? tenCuoi(A.duLieu.thuMucFile) : ''].filter(Boolean).join(' · '));
    chu($('chuDoiDot'), dot ? 'Đổi đợt…' : 'Chọn thư mục đợt…');
    $('nutChonDot').classList.toggle('co', !!dot);
    $('nutChonDot').title = dot ? `${dot}\nBấm để đổi sang đợt khác` : 'Bấm để chọn thư mục đợt';
    $('dotKhoa').hidden = !d.dangChay;
    $('nutMoDot').disabled = !dot;
    if ($('hopDot').open) capHopDot();
    $('nutNapLai').disabled = !A.duLieu.file;
    for (const i of ['nutChonFile', 'nutChonThuMuc', 'nutChonDot', 'nutTienDo', 'nutKhoiPhuc']) $(i).disabled = d.dangChay;
    $('nutKhoiPhuc').title = d.dangChay ? 'Đang chạy – dừng hẳn rồi mới khôi phục tiến độ' : 'Đưa trạng thái TB về như một bản sao lưu app tự giữ (10 phút một bản). Tiến độ hiện tại được giữ thành một bản riêng để quay lại';
    $('nutTienDo').hidden = A.donVi !== 'vy' || !b1 || d.dangChay;
    // [app] 04.12-21: đang chạy thì các nút đổi dữ liệu (đều bị khóa) ẩn đi cho gọn
    $('nutKhoiPhuc').hidden = !!d.dangChay;
    $('chonRieng').hidden = !!d.dangChay;
    // 2 Cửa sổ Chrome
    veDs($('dsPhien'), A.luong.map((l) => {
      const [txt, mau0] = TT_LUONG[l.trangThai] || [l.trangThai, ''];
      const mau = l.nghi && !['loi', 'chua-dang-nhap'].includes(l.trangThai) ? '' : mau0;
      const buoc = sach(l.buoc);
      let dong1 = l.tb ? `TB ${l.tb}${l.trangThai === 'dang-chay' ? '' : ' · ' + txt.toLowerCase()}` : txt;
      let dong2 = l.trangThai === 'cho-ban' || l.trangThai === 'loi' ? l.ghiChu : l.trangThai === 'dang-chay' ? buoc || l.ghiChu : l.ghiChu || (l.trangThai === 'chua-dang-nhap' ? 'Đăng nhập VBDLIS trong cửa sổ này' : l.taiKhoan);
      if (l.nghi && !['loi', 'chua-mo', 'chua-dang-nhap'].includes(l.trangThai)) {
        dong1 = `${l.tb && l.chay ? `TB ${l.tb} · ` : ''}Đã tắt`;
        dong2 = l.chay ? 'Đứng chờ ở thao tác kế tiếp – bấm “Tiếp tục” để chạy tiếp' : 'Lượt chạy không dùng phiên này';
      }
      const mo = l.trangThai === 'chua-mo' || l.trangThai === 'loi';
      const ld = l.vaiTro === 'ld';
      return {
        k: l.ten, c: 'phien ' + mau, t: [l.taiKhoan, l.ghiChu, l.cong && 'cổng ' + l.cong].filter(Boolean).join(' – '),
        h: `<b>${esc(l.ten)}</b><div><span>${esc(dong1)}</span>${dong2 ? `<small>${esc(dong2)}</small>` : ''}${captchaDong(l.captcha)}</div>` +
          `<button class="vai${ld ? ' ld' : ''}" data-vaitro="${esc(l.ten)}"${l.chay ? ' disabled' : ''} title="${ld ? 'Lãnh đạo' : 'Chuyên viên'}${l.chay ? '' : ' – bấm để đổi'}" aria-label="Vai trò ${esc(l.ten)}: ${ld ? 'Lãnh đạo' : 'Chuyên viên'}">${ld ? 'LĐ' : 'CV'}</button>` +
          `<button class="nut" data-luong="${esc(l.ten)}">${mo ? 'Mở' : 'Hiện'}</button>` +
          `<button class="nut${l.nghi ? ' chinh' : ''}" data-nghi="${esc(l.ten)}" title="${l.nghi ? 'Phiên đang tắt – bấm để chạy tiếp' : 'Tắt phiên này: luồng dừng ở thao tác kế tiếp (giữ TB đang làm), lượt chạy không dùng phiên này. Bấm lại để chạy tiếp'}" aria-label="${l.nghi ? 'Bật lại' : 'Tắt'} phiên ${esc(l.ten)}">${l.nghi ? 'Tiếp tục' : 'Tắt'}</button>` +
          // [app] 06.12-09 nút × = đóng hẳn cửa sổ Chrome của luồng này (chỉ hiện khi cửa sổ đang mở)
          `<button class="nut vuong dong-cs" data-dongcs="${esc(l.ten)}"${l.trangThai === 'chua-mo' ? ' hidden' : ''}${l.chay ? ' disabled' : ''} title="${l.chay ? 'Luồng đang chạy – bấm Tắt trước rồi mới đóng' : 'Đóng cửa sổ Chrome này'}" aria-label="Đóng Chrome ${esc(l.ten)}">${ico('dong')}</button>`,
      };
    }));
    // [app] 04.12-21 (bạn gửi ảnh: “cái cửa sổ chrome quản lý bé này thì quản lý kiểu gì” – 5 luồng chỉ thấy 1 dòng): danh sách luồng luôn cao đủ
    // tối đa 5 dòng (nhiều hơn thì cuộn trong khung); bàn điều khiển bên trái cuộn nếu màn hình thấp
    const dsP = $('dsPhien');
    const caoP = [...dsP.children].slice(0, 5).reduce((a, e) => a + e.offsetHeight, 0);
    const minP = (caoP || 48) + 2 + 'px';
    if (dsP.style.minHeight !== minP) dsP.style.minHeight = minP;
    const so = $('soChrome');
    if (document.activeElement !== so) so.value = A.luong.length;
    so.max = A.luongToiDa;
    $('nutBot').disabled = A.luong.length <= 1;
    $('nutThem').disabled = A.luong.length >= A.luongToiDa;
    const chua = A.luong.filter((l) => l.trangThai === 'chua-mo').length;
    $('nutMoLuong').classList.toggle('chinh', toi === 2 && chua > 0);
    // [app] 06.12-10: đang chạy cũng bấm được – app dừng an toàn rồi đóng
    $('nutDongHet').disabled = !!d.sauDung || A.luong.every((l) => l.trangThai === 'chua-mo');
    ghi($('nutDongHet'), ico('dong') + (d.sauDung ? 'Đang dừng…' : 'Đóng tất cả'));
    $('nutDongHet').title = d.sauDung ? 'Đang dừng an toàn – các luồng dừng hẳn thì app đóng Chrome' : d.dangChay ? 'Dừng an toàn (làm xong bước đang dở) rồi đóng mọi cửa sổ Chrome của các luồng' : 'Đóng mọi cửa sổ Chrome của các luồng (trước khi tắt máy). Lần sau bấm “Mở tất cả” để mở lại';
    const duoc = Math.max(0, Math.floor((A.ramTrong - 1) / 0.6)); // mỗi Chrome VBDLIS tốn khoảng 0,6 GB RAM
    chu($('goiYRam'), `RAM trống ${soVn(A.ramTrong)} GB, mở thêm được khoảng ${duoc} Chrome${chua > duoc ? ' (nhiều hơn máy sẽ chậm)' : ''}`);
    // 3 Chạy
    $('nutChay').hidden = d.dangChay;
    if (d.dangChay && $('hangDung').hidden) hienDung = Date.now();
    $('hangDung').hidden = !d.dangChay;
    $('nutChay').classList.toggle('chinh', toi === 3);
    ghi($('nutChay'), ico('chay') + (chon.length ? `Chạy ${chon.length} TB đã chọn` : 'Chạy'));
    ghi($('nutTamDung'), d.tamDung ? ico('chay') + 'Tiếp tục' : ico('tam') + 'Tạm dừng');
    $('nutTamDung').classList.toggle('chinh', !!d.tamDung);
    ghi($('nutDungAnToan'), ico('dung') + (d.dungNgay ? 'Đang dừng…' : d.dungAnToan ? 'Dừng ngay' : 'Dừng an toàn'));
    $('nutDungAnToan').title = d.dungAnToan ? 'Dừng ở thao tác kế tiếp' : 'Các luồng làm xong việc đang dở rồi dừng. Bấm lần nữa: dừng ngay';
    $('nutDungAnToan').disabled = !!d.dungNgay;
    $('thieuTk').hidden = !!(A.caiDat.cv && A.caiDat.ld);
    // [app] 06.12-10 Xong việc thì…
    if (document.activeElement !== $('chonKhiXong')) $('chonKhiXong').value = A.khiXong || '';
    const viecSau = A.khiXong === 'tat' ? 'đóng Chrome, tắt máy' : 'đóng Chrome';
    const goiY = d.sauDung ? `Đang dừng an toàn – dừng hẳn thì ${d.sauDung === 'xong' ? viecSau : 'đóng Chrome'}`
      : d.dangChay && A.khiXong && d.xongSau >= 0 ? `Chỉ còn luồng Lãnh đạo chạy: ${Math.max(1, Math.ceil(d.xongSau / 60000))} phút nữa không có hồ sơ mới thì app dừng, ${viecSau}`
      : A.khiXong === 'tat' ? 'Tắt máy chỉ cho lần này; trước khi tắt có 60 giây để huỷ' : '';
    $('goiYXong').hidden = !goiY;
    chu($('goiYXong'), goiY);
    if (document.activeElement !== $('oXacNhan')) $('oXacNhan').checked = !!A.xacNhan;
    if (!captchaDangDoi && document.activeElement !== $('oCaptchaTuDong')) $('oCaptchaTuDong').checked = !!A.captchaTuDong;
    $('oCaptchaTuDong').disabled = captchaDangDoi;
    const coLd = A.luong.some((l) => l.vaiTro === 'ld' && l.trangThai !== 'chua-mo');
    $('dongChon').classList.toggle('co', !!chon.length);
    ghi($('dongChon'), chon.length
      ? `Chỉ chạy TB ${esc(chon.slice(0, 8).join(', '))}${chon.length > 8 ? '…' : ''}${d.dangChay ? '' : ' <button class="nut chu">Bỏ chọn</button>'}${coLd ? '<br>Luồng Lãnh đạo vẫn ký mọi hồ sơ đang ở bước 3.' : ''}`
      : '');
  }

  // số phiên bản đang chạy: cạnh tên app (bấm → trang Cài đặt, có ghi bản này sửa gì, mở lúc nào)
  function veBan() {
    const n = $('nhanBan');
    n.hidden = !A.ban;
    n.classList.toggle('cu', !!A.banMoi);
    chu(n, `Bản ${A.ban}`);
    const t = A.banMoi ? (A.banMoi.github ? `Đã tải bản ${A.banMoi.ban} từ GitHub, app chưa đổi sang` : `Trên máy đã có bản ${A.banMoi.ban}, app chưa đổi sang`) : 'Đang là bản mới nhất trên máy';
    const d = new Date(A.banMo || 0);
    const h = (x) => String(x).padStart(2, '0');
    const luc = `${h(d.getHours())}:${h(d.getMinutes())} ngày ${h(d.getDate())}/${h(d.getMonth() + 1)}`;
    n.title = `${t}. App mở bản này lúc ${luc}.`;
    ghi($('soBan'), A.ban ? `<b>Phiên bản đang chạy: ${esc(A.ban)}</b>${esc(t)}. App mở bản này lúc ${esc(luc)}.${A.banTin ? `<br>Bản này có: ${esc(A.banTin)}.` : ''}` : '');
    // [app] 06.12-14 tự cập nhật qua GitHub
    const g = A.github || {};
    const gio = (x) => { const e = new Date(x); return `${h(e.getHours())}:${h(e.getMinutes())}`; };
    let s = '';
    if (g.lyDo === 'nguon') s = '<b>Cập nhật cho máy khác qua GitHub</b>Máy này là máy nguồn (thư mục có .git) nên không tải bản từ GitHub. Bạn commit + push lên GitHub (số bản trong phien-ban.json đã đổi) thì máy khác tự lên bản mới trong khoảng 10 phút, lúc app ở máy đó rảnh.';
    else if (g.bat) {
      const gn = g.ganNhat;
      s = '<b>Tự cập nhật qua GitHub</b>' + (g.dang ? 'Đang kiểm / tải bản mới…'
        : g.san ? `Đã tải bản ${esc(g.san.ban)} (${g.san.soTep} tệp đổi, đã chạy thử được) – app rảnh thì thay tệp rồi tự khởi động lại.`
        : g.kiemLuc ? `Kiểm lúc ${gio(g.kiemLuc)}: ${gn ? `trên GitHub là bản ${esc(gn.ban)}${gn.ban === A.ban ? ' – máy này đã mới nhất' : g.cuHon ? ' – cũ hơn máy này, giữ bản trên máy' : ''}` : 'chưa đọc được GitHub'}.`
        : 'App mở được 1 phút thì kiểm lần đầu, rồi 10 phút một lần.')
        + (!g.dang && g.kiemLuc && g.henLuc > Date.now() ? ` Lần kiểm tới ${gio(g.henLuc)}.` : '')
        + (g.loi ? `<br><span class="nho can">${esc(g.loi)}</span>` : '');
    }
    ghi($('ghBan'), s);
    $('ghBan').hidden = !s;
    $('nutKiemGh').hidden = !g.bat;
    $('nutKiemGh').disabled = !!g.dang;
  }

  // [app] 06.12-10: thanh đỏ đếm ngược tắt máy (tự đếm mỗi giây)
  let tatMayBip = 0;
  function veTatMay() {
    if (!$('tatMay')) return; // trang “Mở app bằng …exe” không có thanh này
    const con = A && A.tatMay ? Math.max(0, Math.ceil((A.tatMay - Date.now()) / 1000)) : -1;
    $('tatMay').hidden = con < 0;
    ghi($('tatMay').querySelector('p'), con < 0 ? '' : `<b>Xong việc – máy tự tắt sau ${con} giây.</b><small>Chrome các luồng đã đóng. Muốn dùng máy tiếp thì bấm Huỷ tắt máy.</small>`);
    if (con >= 0 && tatMayBip !== A.tatMay) { tatMayBip = A.tatMay; bip(); }
  }
  setInterval(veTatMay, 1000);

  function veBao() {
    veTatMay();
    const m = A.banMoi;
    $('banMoi').hidden = !m;
    $('nutCapNhat').hidden = !!(m && m.ngay);
    ghi($('banMoi').querySelector('p'), m ? `<b>Có bản app mới ${esc(m.ban)}.</b> ${m.ngay ? 'Các luồng làm xong bước đang dở rồi app khởi động lại và chạy tiếp.' : A.dieuKhien.dangChay ? 'Hết lượt chạy này app tự khởi động lại. Bấm Cập nhật ngay: dừng an toàn, khởi động lại, rồi chạy tiếp.' : 'App tự khởi động lại khi bạn không thao tác 20 giây. Cửa sổ Chrome và tiến độ giữ nguyên.'}${m.noiDung ? `<small>${esc(m.noiDung)}</small>` : ''}` : '');
    if (m && Date.now() - hdCuoi < (suaCd || document.querySelector('dialog[open]') || !$('ngan').hidden ? 300000 : 30000)) baoBan();
    $('nghiTienDo').hidden = !A.nghi;
    ghi($('nghiTienDo').querySelector('p'), A.nghi ? `<b>Chưa cho chạy.</b> Tiến độ: ${esc(A.nghi)}. Xem lại từng TB; TB đã tiếp nhận trên VBDLIS thì đổi sang đúng bước của nó.` : '');
    const ds = A.luong.filter((x) => x.trangThai === 'cho-ban');
    $('choBan').hidden = !ds.length;
    // luồng hỏi xác nhận: trả lời ngay ở đây hoặc trên thanh vàng trong cửa sổ Chrome của luồng
    veDs($('choBan'), ds.map((x) => {
      const n = x.xacNhan;
      const nut = n ? (n.tl ? '<span class="nho">đã trả lời</span>' : ['dung', 'cho'].map((v) => `<button class="nut${v === 'cho' ? ' chinh' : ''}" data-tl="${v}" data-ten="${esc(x.ten)}" data-id="${esc(n.id)}">${v === 'cho' ? 'Cho bấm' : 'Dừng TB này'}</button>`).join('')) : '';
      return { k: x.ten, c: 'bao', h: `${ico('canh')}<p><b>${esc(x.ten)} ${n ? 'hỏi bạn' : 'cần bạn'}:</b> ${esc(n ? n.cau : `${x.tb ? `TB ${x.tb} – ` : ''}${boHinh(x.ghiChu)}`)}</p>${nut}<button class="nut" data-luong="${esc(x.ten)}">Mở cửa sổ</button>` };
    }));
  }

  function veDocSo() {
    const d = A.dieuKhien;
    const n = A.tb.length;
    const xong = dem('xong');
    const chay = A.luong.filter((l) => l.chay).length;
    const san = A.luong.some((l) => MO_ROI.has(l.trangThai));
    const chon = new Set(A.chon || []);
    const con = A.tb.filter((t) => CON_VIEC.has(t.trangThai) && (!chon.size || chon.has(String(t.so)))).length;
    const vuong = dem('kiem-tay') + dem('loi') + dem('bo-qua');
    const l = d.luotNay || { tong: 0, xong: 0 };
    const pt = l.tong ? Math.round((l.xong / l.tong) * 100) : 0;
    const luot = `${l.xong} / ${l.tong} TB lượt này, đã chạy ${thoiLuong(d.daChayMs)}${d.conLaiMs ? `, còn khoảng ${thoiLuong(d.conLaiMs)}` : ''}`;
    const loiLien = d.cauDao.loiLienTiep ? `, ${d.cauDao.loiLienTiep} / ${d.cauDao.nguong} lỗi liền nhau` : '';
    const [cau, phu] = d.dangChay
      ? [d.tuTiep ? `Nghỉ vì nhiều lỗi liền nhau, tự chạy tiếp lúc ${d.tuTiep}` : d.tamDung ? 'Đang tạm dừng' : d.dungNgay ? 'Đang dừng ngay' : d.dungAnToan ? 'Đang dừng an toàn, chờ các cửa sổ làm xong việc dở' : `Đang chạy trên ${chay} cửa sổ`, luot + loiLien]
      : !n ? ['Chưa có dữ liệu', 'Bắt đầu ở bước 1: chọn thư mục đợt có file dữ liệu và các thư mục TB.']
        : !con && chon.size ? ['Các TB đã tích không còn việc', 'Bỏ chọn ở bước 3 để chạy các TB còn lại.']
        : !con ? [vuong ? `Hết việc tự chạy, còn ${vuong} TB cần bạn xem` : 'Đã xong cả đợt', l.tong ? luot : '']
          : !san ? [`${con} TB đang chờ chạy`, 'Bước 2: mở Chrome rồi đăng nhập VBDLIS trong từng cửa sổ.']
            : [`Sẵn sàng chạy ${con} TB`, (l.tong ? `Lượt trước xong ${l.xong} / ${l.tong} TB. ` : '') + (vuong ? `${vuong} TB cần bạn xem. ` : '') + (chon.size ? 'Chỉ các TB đã tích, TB khác giữ nguyên.' : 'Bấm Chạy ở bước 3.')];
    chu($('cauChinh'), cau);
    chu($('cauPhu'), phu);
    ghi($('soLon'), n ? `<b>${xong}<span> / ${n}</span></b>TB đã xong` : '');
    $('vachLuot').hidden = !d.dangChay;
    $('vachLuot').firstElementChild.style.width = pt + '%';
    $('vachLuot').setAttribute('aria-valuenow', pt);
  }

  // mảnh bản đồ địa chính cho lúc chưa có dữ liệu
  const THUA = '<svg class="anh-thua" viewBox="0 0 236 132" aria-hidden="true"><path class="b" d="M2 2h62l6 40-68 8z"/><path class="b" d="M64 2h58l-2 46-50-6z"/><path class="c" d="m70 42 50 6 4 40-52 4z"/>' +
    '<path class="a" d="M122 2h60l8 42-70 4zM182 2h52v50l-44-8zM2 50l68-8 2 50-70 6zM120 48l70-4 4 46-70-2zM190 44l44 8v42l-40-4zM2 98l70-6 4 38H2zM72 92l52-4 2 42H76zM124 88l70 2-2 40h-66zM194 90l40 4v36h-42z"/>' +
    '<path d="M2 2h232v128H2zM64 2l6 40 2 50 4 38M122 2l-2 46 4 40 2 42M182 2l8 42 4 46-2 40M2 50l68-8 50 6 70-4 44 8M2 98l70-6 52-4 70 2 40 4"/><path class="g" d="M97 70c-9-11-13-17-13-23a13 13 0 0 1 26 0c0 6-4 12-13 23z"/><circle cx="97" cy="47" r="4.5" fill="#fff" stroke="none"/></svg>';

  // nghĩa của các mã kiểm tra (“P05; P12”) của một TB: ưu tiên dòng kiểm tra ghi đúng số TB đó
  const nghiaKt = (ma, so) => String(ma || '').split(/;\s*/).filter(Boolean).map((m) => {
    const ds = (A.duLieu.kiemTra || []).filter((k) => k.ma === m);
    const k = ds.find((x) => String(x.so || '').split(/,\s*/).includes(String(so))) || ds[0];
    return k ? `${m}: ${sach(String(k.noiDung).replace(/^P\d+ – /, ''))}` : m;
  });

  const khopTim = (t, q) => !q || String(t.so).toLowerCase().includes(q) || String(t.soBienNhan || '').toLowerCase().includes(q);

  function veTb() {
    const q = $('timTb').value.trim().toLowerCase();
    // Bước 1…5 luôn hiện (kể cả 0); tình trạng kèm theo chỉ hiện khi có
    const so = (k) => A.tb.reduce((n, t) => n + khop(t, k), 0);
    veDs($('locTb'), [['tat-ca', 'Tất cả'], ...Object.keys(BUOC).map((k) => [k, 'Bước ' + k[1]]), ['xong', 'Xong'], ['hoan', 'Tạm hoãn'], ...Object.entries(PHU)].map(([k, t]) => [k, t, so(k)])
      .filter(([k, , n]) => n || k === loc || k === 'tat-ca' || k === 'xong' || BUOC[k])
      .map(([k, t, n]) => ({ k, t: BUOC[k] || '', c: PHU[k] ? 'kem' : '', h: `${k === 'tat-ca' ? '' : PHU[k] ? `<i class="cham g-${k}"></i>` : muc(k)}${t} <b>${n}</b>` })), 'button');
    for (const b of $('locTb').children) b.setAttribute('aria-pressed', String(b.dataset.k === loc));
    // [app] 06.12-10: lọc Tạm hoãn → các nhóm lý do (bấm tên nhóm = chỉ xem nhóm đó; nhóm làm lại được có nút Làm tiếp cả nhóm)
    const nh = loc === 'hoan' ? Object.entries(A.nhomHoan || {}).map(([k, g]) => [k, g, A.tb.filter((t) => tt(t) === 'hoan' && t.nhom === k).length]).filter((x) => x[2]) : [];
    if (locHoan && !nh.some((x) => x[0] === locHoan)) locHoan = '';
    $('nhomHoan').hidden = !nh.length;
    veDs($('nhomHoan'), nh.map(([k, g, n]) => ({
      k, c: 'nhom' + (k === locHoan ? ' on' : ''), t: g.giai,
      h: `<button class="nhom-ten" data-nhom="${esc(k)}" aria-pressed="${k === locHoan}"><b>${n}</b>${esc(g.ten)}</button>` +
        (g.lai ? `<button class="nut" data-lainhom="${esc(k)}">${ico('chay')}Làm tiếp ${n} TB</button>` : `<small>${esc(g.giai)}</small>`),
    })));
    const ds = A.tb.filter((t) => khop(t, loc) && khopTim(t, q) && (loc !== 'hoan' || !locHoan || t.nhom === locHoan));
    const chon = new Set(A.chon || []);
    const nChon = ds.filter((t) => chon.has(String(t.so))).length;
    $('chonHet').checked = !!ds.length && nChon === ds.length;
    $('chonHet').indeterminate = nChon > 0 && nChon < ds.length;
    $('nutXuat').disabled = !A.tb.length;
    veDs(than, ds.slice(0, 2000).map((t) => ({
      k: String(t.so), c: `s-${t.trangThai}${xem === String(t.so) ? ' xem' : ''}`,
      h: `<td class="o"><input type="checkbox" aria-label="Chọn TB ${esc(t.so)}"${chon.has(String(t.so)) ? ' checked' : ''}></td><td class="so-tb">${esc(t.so)}</td><td class="ma cot-sbn">${esc(t.soBienNhan || '')}</td>` +
        `<td>${nhanTt(t)}</td>` +
        `<td>${esc(sach(t.buoc))}${t.vanDe ? `<span class="van-de">${esc(sach(t.vanDe))}</span>` : ''}${t.canhBao ? ` <span class="nhan-p" title="${esc(nghiaKt(t.canhBao, t.so).join('\n'))}">${esc(t.canhBao)}</span>` : ''}</td>` +
        `<td class="mo cot-l">${esc(t.luong || '')}</td><td class="mo cot-luc" title="${esc(t.luc || '')}">${esc(gioGon(t.luc))}</td><td class="vuong"><button class="nut vuong" aria-label="Việc với TB ${esc(t.so)}" title="Làm tiếp, đánh dấu, làm lại…">${ico('cham3')}</button></td>`,
    })), 'tr');
    $('trongTb').hidden = !!ds.length;
    ghi($('trongTb'), A.tb.length ? '<b>Không có TB nào khớp</b><span>Bỏ bớt chữ tìm hoặc chọn “Tất cả”.</span>'
      : THUA + '<b>Danh sách TB sẽ hiện ở đây</b><span>Chọn dữ liệu ở bước 1. App đọc và kiểm tra dữ liệu, chưa chạy gì cho tới khi bạn bấm Chạy.</span>');
    $('bangTb').hidden = !A.tb.length;
    $('thanhTb').hidden = !A.tb.length;
  }

  function veKiemTra() {
    const kt = A.duLieu.kiemTra || [];
    veDs($('locKt'), Object.entries(MUC).map(([k, t]) => [k, t, kt.filter((x) => x.muc === k).length]).filter((x) => x[2]).map(([k, t, n]) => ({ k, h: `<i class="m-${k}"></i>${t} <b>${n}</b>` })), 'button');
    for (const b of $('locKt').children) b.setAttribute('aria-pressed', String(b.dataset.k === locKt));
    const thu = { 'loi-cung': 0, 'canh-bao': 1, 'chuan-hoa': 2 };
    ghi($('dsKt'), kt.filter((k) => !locKt || k.muc === locKt).sort((a, b) => thu[a.muc] - thu[b.muc]).slice(0, 500).map((k) => {
      const so = String(k.so || '').split(/,\s*/).filter(Boolean);
      return `<div class="kt-dong"><b class="m-${esc(k.muc)}">${esc(k.ma)}</b><span>${esc(sach(String(k.noiDung).replace(/^P\d+ – /, '')))}${k.viTri ? `<small>${esc(k.viTri)}</small>` : ''}</span>` +
        `<span class="tbs">${so.length ? 'TB ' + so.slice(0, 12).map((s) => (timTb(s) ? `<button class="nut chu" data-so="${esc(s)}">${esc(s)}</button>` : esc(s))).join(' ') + (so.length > 12 ? ` và ${so.length - 12} TB nữa` : '') : ''}</span></div>`;
    }).join('') || `<div class="trong">${A.duLieu.file ? 'Không có gì phải xem.' : 'Chưa có dữ liệu. Chọn file ở bước 1.'}</div>`);
    veDs($('bangChiTiet').tBodies[0], (A.chiTiet || []).map((t) => ({
      k: String(t.so), c: xem === String(t.so) ? 'xem' : '',
      h: `<td class="so-tb">${esc(t.so)}</td><td class="ma cot-sbn">${esc(t.soBienNhan || '')}</td><td>${esc(t.nguoiNop || '')}</td><td class="c-n">${esc(t.soChu)}</td><td class="c-n">${esc(t.soThua)}</td><td class="c-n">${t.soFile ? (t.soDaTai ? `<span class="${t.soDaTai >= t.soFile ? 'tai-luu' : 'tai-do'}" title="đã tải lên VBDLIS ${esc(t.soDaTai)}/${esc(t.soFile)} file">${esc(t.soDaTai)}/${esc(t.soFile)}</span>` : esc(t.soFile)) : '<span class="m-canh-bao">0</span>'}</td><td>${t.kiemTra ? `<span class="nhan-p" title="${esc(nghiaKt(t.kiemTra, t.so).join('\n'))}">${esc(t.kiemTra)}</span>` : ''}</td>`,
    })), 'tr');
  }

  let loiXem = ''; // dòng lỗi cuối đã xem ở trang Nhật ký
  const khoaNk = (d) => d.luc + d.luong + d.tb + d.noiDung;
  const dongNk = (d) => `<div class="${d.muc === 'tin' ? '' : d.muc === 'loi' ? 'loi' : 'canh'}"><time>${esc(d.luc)}</time><em>${esc(d.luong || '')}</em><em>${d.tb ? 'TB ' + esc(d.tb) : ''}</em><p>${esc(sach(d.noiDung))}</p></div>`;
  function veNk(el, ds) {
    const cuoi = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    ghi(el, ds.map(dongNk).join('') || '<div class="khong">Chưa có dòng nào.</div>');
    if (cuoi) el.scrollTop = el.scrollHeight;
  }
  function veNhatKy() {
    if (trang === 'nhatky') {
      const q = $('timNk').value.trim().toLowerCase();
      veNk($('nkDay'), (locNk === 'loi' ? A.loi : A.nhatKy).filter((d) => !q || `${d.luong} tb ${d.tb} ${d.noiDung}`.toLowerCase().includes(q)));
      loiXem = A.loi.length ? khoaNk(A.loi[A.loi.length - 1]) : '';
    }
    const i = A.loi.map(khoaNk).lastIndexOf(loiXem);
    const moi = A.loi.length - 1 - i;
    $('demLoi').hidden = !moi;
    chu($('demLoi'), moi > 99 ? '99+' : String(moi));
  }

  function veCaiDat() {
    const f = $('formCaiDat');
    // [app] 06.12-11 tình trạng mật khẩu tự đăng nhập
    const mk = A.matKhau || {};
    for (const [vt, Vt] of [['cv', 'Cv'], ['ld', 'Ld']]) {
      const sai = mk['sai' + Vt];
      const hong = mk['hong' + Vt];
      const t = $('mkTt' + Vt);
      chu(t, sai ? `VBDLIS báo: ${sai} – lưu lại mật khẩu đúng` : hong ? '3 lần liền chưa vào được – lưu lại để app thử ngay' : mk[vt] ? 'Đã lưu – gõ mật khẩu mới để đổi' : 'Chưa lưu');
      t.classList.toggle('can', !!(sai || hong));
      t.classList.toggle('co', !!mk[vt] && !sai && !hong);
      document.querySelector(`[data-xoamk="${vt}"]`).hidden = !mk[vt];
      $('mk' + Vt).placeholder = mk[vt] ? '••••••• (đã lưu)' : 'Gõ mật khẩu';
    }
    if (suaCd || f.contains(document.activeElement)) return;
    for (const [k, v] of Object.entries(A.caiDat || {})) if (f.elements[k]) f.elements[k].value = v;
  }

  const daKeu = new Set();
  let bipCuoi = 0;
  function bip() {
    if (Date.now() - bipCuoi < 15000) return;
    bipCuoi = Date.now();
    try {
      const c = new AudioContext();
      [880, 1175].forEach((hz, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.15, c.currentTime + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + i * 0.18 + 0.16);
        o.connect(g).connect(c.destination);
        o.start(c.currentTime + i * 0.18);
        o.stop(c.currentTime + i * 0.18 + 0.17);
      });
    } catch (e) {}
  }

  function ve() {
    veDau();
    veBuoc();
    veBao();
    veDocSo();
    veTb();
    if (trang === 'dulieu') veKiemTra();
    veNhatKy();
    veCaiDat();
    veNgan();
    // câu hỏi xác nhận: kêu một lần cho mỗi câu; việc khác cần bạn: nhắc lại
    const moi = A.luong.filter((x) => x.xacNhan && !x.xacNhan.tl && !daKeu.has(x.xacNhan.id));
    moi.forEach((x) => daKeu.add(x.xacNhan.id));
    if (moi.length || A.luong.some((x) => x.trangThai === 'cho-ban' && !x.xacNhan)) bip();
  }

  // ---------------- kết nối ----------------
  const het = (tieuDe, noiDung) => { document.body.innerHTML = `<div class="het"><img src="icon-256.png" alt="" width="56" height="56"><b>${tieuDe}</b><span>${noiDung}</span></div>`; };
  // bạn vừa bấm / gõ trên bảng: báo app khoan tự khởi động lại
  let banLuc = 0;
  let hdCuoi = 0;
  for (const k of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(k, () => { hdCuoi = Date.now(); }, { capture: true, passive: true });
  function baoBan() {
    if (Date.now() - banLuc < 8000) return;
    banLuc = Date.now();
    fetch('/api/lenh', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ma': MA }, body: '{"lenh":"dangBan"}' }).catch(() => {});
  }
  setInterval(() => { if (A && A.banMoi) veBao(); }, 5000);
  let banDau = null; // bản app lúc mở bảng: app đã khởi động lại bằng bản khác → tải lại bảng
  // [app] 06.12-12: bảng ở trong cửa sổ app riêng (VBDLIS Tự Động.exe, WebView2) → báo cửa sổ: app đang chạy hay không (đóng cửa sổ lúc đang chạy
  // → app xuống khay đồng hồ), app đã thoát (cửa sổ tự đóng). Mở bằng Chrome thì không có chrome.webview – bỏ qua
  let voChay = '';
  const baoVo = (s) => { try { if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage(s); } catch {} };
  function noi() {
    const es = new EventSource('/api/su-kien?t=' + encodeURIComponent(MA));
    es.addEventListener('anh', (e) => {
      A = JSON.parse(e.data);
      if (banDau == null) banDau = A.ban;
      else if (banDau !== A.ban) return location.reload();
      const ch = A.dieuKhien && A.dieuKhien.dangChay ? 'chay:1' : 'chay:0';
      if (ch !== voChay) { voChay = ch; baoVo(ch); }
      veBan();
      chu($('ketNoi'), 'đã nối');
      $('ketNoi').className = 'ket-noi on';
      ve();
    });
    es.addEventListener('thoat', () => { es.close(); het('App đã thoát', 'Có thể đóng cửa sổ này.'); baoVo('thoat'); });
    es.onerror = () => {
      if (!$('ketNoi')) return;
      chu($('ketNoi'), 'mất kết nối, đang nối lại…');
      $('ketNoi').className = 'ket-noi';
      if (es.readyState === 2) { es.close(); setTimeout(noi, 3000); }
    };
  }
  if (!MA) het('VBDLIS Tự Động', 'Mở app bằng “VBDLIS Tự Động.exe”.');
  else noi();
})();
