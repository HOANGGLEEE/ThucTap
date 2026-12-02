'use strict';
// Bảng điều khiển VBDLIS Tự Động – nhận ảnh trạng thái từ máy chủ nội bộ (SSE) và gửi lệnh (POST kèm mã bí mật trong #).
(() => {
  const MA = location.hash.slice(1);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // chỉ ghi khi nội dung đổi (ghi lại giữa lúc bạn đang bấm nút thì cú bấm mất)
  const daGhi = new WeakMap();
  const ghi = (el, html) => { if (daGhi.get(el) !== html) { daGhi.set(el, html); el.innerHTML = html; } };
  let A = null; // ảnh trạng thái gần nhất
  let locTrangThai = 'tat-ca';
  let tbChon = null;

  const TT = {
    chua: ['○ Chưa chạy', ''],
    'do-dang': ['◐ Đang dở', ''],
    dang: ['⊢ Đang làm', 'dang'],
    xong: ['✓ Xong', 'xong'],
    'cho-ld': ['● Chờ lãnh đạo', ''],
    'kiem-tay': ['▲ Cần kiểm tra tay', 'kiem-tay'],
    loi: ['× Lỗi lúc chạy', 'loi'],
    'bo-qua': ['⊘ Lỗi dữ liệu', 'loi'],
    'cho-ban': ['⏸ Chờ bạn', 'cho-ban'],
    'cho-file': ['📎 Chờ file', 'kiem-tay'],
  };
  const TT_LUONG = {
    'chua-mo': ['Chrome chưa mở', ''],
    'chua-dang-nhap': ['Chưa đăng nhập', 'vang'],
    'san-sang': ['Đã đăng nhập – sẵn sàng', 'xanh'],
    'dang-chay': ['Đang chạy', 'dang'],
    'tam-dung': ['Tạm dừng', 'vang'],
    'cho-ban': ['Chờ bạn', 'vang'],
    loi: ['Lỗi', 'do'],
    dung: ['Đã dừng', ''],
  };

  async function lenh(l, them = {}) {
    try {
      const r = await fetch('/api/lenh', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ma': MA }, body: JSON.stringify({ lenh: l, ...them }) });
      const j = await r.json();
      if (!j.ok) alert(j.loi || 'Lệnh lỗi');
      return j;
    } catch (e) {
      alert('Không gửi được lệnh: ' + e.message);
      return { ok: false };
    }
  }

  // ---- tab ----
  $('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    for (const x of document.querySelectorAll('#tabs button')) x.classList.toggle('on', x === b);
    for (const s of document.querySelectorAll('section.trang')) s.classList.toggle('on', s.dataset.trang === b.dataset.tab);
  });

  // ---- nút ----
  $('nutMoLuong').onclick = () => lenh('moLuong');
  // số Chrome: − / + / gõ số; “Thêm Chrome” = thêm rồi mở luôn cửa sổ để đăng nhập (đang chạy cũng thêm được, đăng nhập xong là vào làm cùng)
  const doiSo = (n, mo) => A && lenh('soLuong', { n, mo });
  $('nutBot').onclick = () => A && lenh('soLuong', { them: -1 });
  $('nutThem').onclick = $('nutThemMo').onclick = () => A && lenh('soLuong', { them: 1, mo: true });
  $('soChrome').onchange = (e) => { const n = parseInt(e.target.value, 10); e.target.blur(); if (n) doiSo(n, false); };
  $('chonDonVi').onchange = async (e) => {
    const s = e.target;
    s.blur();
    await lenh('doiDonVi', { donVi: s.value });
    if (A) s.value = A.donVi; // đang chạy thì app không cho đổi → trả lại ô cũ
  };
  $('nutTienDo').onclick = async () => { const j = await lenh('napTienDo'); if (j.ok && !j.huy) alert(`Đã nạp: tiến độ ${j.tb} TB, ${j.mau} mẫu tab Trường.`); };
  $('nutKiemPhien').onclick = () => lenh('kiemPhien');
  $('nutXepCuaSo').onclick = () => lenh('xepCuaSo');
  $('nutXuat').onclick = async () => { const j = await lenh('xuatKetQua'); if (j.ok) alert('Đã ghi: ' + j.file); };
  $('nutChonFile').onclick = () => lenh('chonFile');
  $('nutNapLai').onclick = () => lenh('napLai');
  $('nutChonThuMuc').onclick = () => lenh('chonThuMuc');
  $('nutChay').onclick = () => lenh('chay');
  $('nutTamDung').onclick = () => lenh(A && A.dieuKhien.tamDung ? 'tiepTuc' : 'tamDung');
  $('nutDungAnToan').onclick = () => lenh('dungAnToan');
  $('nutThoat').onclick = () => { if (confirm('Thoát app? Các luồng đang chạy sẽ dừng ngay; cửa sổ Chrome của các luồng vẫn mở (giữ đăng nhập).')) lenh('thoat'); };
  $('timTb').oninput = () => veTb();
  $('formCaiDat').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const j = await lenh('caiDat', { caiDat: { ...Object.fromEntries(f.entries()), tuISO: e.target.elements.tuISO.checked } });
    $('kqCaiDat').textContent = j.ok ? 'Đã lưu.' : '';
  };

  // menu chuột phải trên bảng TB: đổi trạng thái tay
  const menu = $('menu');
  document.addEventListener('click', () => { menu.hidden = true; });
  $('bangTb').addEventListener('contextmenu', (e) => {
    const tr = e.target.closest('tr[data-so]');
    if (!tr) return;
    e.preventDefault();
    const so = tr.dataset.so;
    menu.innerHTML = `<button data-tt="lam-tiep">▶ Làm tiếp TB ${esc(so)} (bỏ tạm hoãn, giữ phần đã làm)</button>` +
      `<button data-tt="chua">○ Làm lại từ bước 1 (xóa lịch sử, tiếp nhận lại)</button>` +
      `<button data-tt="xong">✓ Đánh dấu “Xong”</button>` +
      `<button data-tt="kiem-tay">▲ Đánh dấu “Cần kiểm tra tay” (không chạy)</button>` +
      (((A.tb.find((t) => String(t.so) === so) || {}).anh) ? '<button data-anh="1">🖼 Xem ảnh lúc lỗi</button>' : '');
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';
    menu.hidden = false;
    menu.onclick = (ev) => {
      if (ev.target.closest('button[data-anh]')) return lenh('xemAnh', { so });
      const b = ev.target.closest('button[data-tt]');
      if (b) lenh('datTrangThai', { so, trangThai: b.dataset.tt });
    };
  });

  // ---- vẽ ----
  const dem = (tt) => (A ? A.tb.filter((t) => t.trangThai === tt).length : 0);
  const thoiLuong = (ms) => {
    if (!ms || ms < 0) return '0 phút';
    const p = Math.round(ms / 60000);
    return p >= 60 ? `${Math.floor(p / 60)} giờ ${p % 60} phút` : `${p} phút`;
  };

  function veTong() {
    $('soTong').textContent = A.tb.length;
    $('soDatChuan').textContent = A.tb.filter((t) => t.trangThai !== 'bo-qua').length;
    $('soBoQua').textContent = dem('bo-qua');
    $('soXong').textContent = dem('xong');
    $('soChoLd').textContent = dem('cho-ld');
    $('soKiemTay').textContent = dem('kiem-tay');
    $('soLoi').textContent = dem('loi');
    $('cauDao').textContent = `${A.dieuKhien.cauDao.loiLienTiep} / ${A.dieuKhien.cauDao.nguong}`;
    $('nhanCheDo').textContent = A.cheDo === 'that' ? 'Thật – VBDLIS' : 'Thử – giả lập';
    $('nhanCheDo').className = 'nhan' + (A.cheDo === 'that' ? ' that' : '');
    const dv = $('chonDonVi');
    ghi(dv, (A.cacDonVi || []).map((d) => `<option value="${esc(d.ma)}">${esc(d.ten)}</option>`).join(''));
    if (document.activeElement !== dv) dv.value = A.donVi;
    dv.disabled = A.dieuKhien.dangChay;
    for (const x of document.querySelectorAll('.ten-dv')) x.textContent = A.tenDonVi || '';
    $('oTuIso').hidden = $('hangTienDo').hidden = A.donVi !== 'vy';
    ghi($('cheDoChan'), A.cheDo === 'that' ? '<span class="that">Chế độ: Thật (VBDLIS) – bấm thật các nút ▲</span>' : 'Chế độ: Thử (trang giả lập)');
    document.title = `VBDLIS Tự Động – ${A.tenDonVi || ''}`;
  }

  function veLuong() {
    ghi($('bangLuong').tBodies[0], A.luong.map((l) => {
      const [txt] = TT_LUONG[l.trangThai] || [l.trangThai];
      return `<tr><td>${esc(l.ten)}${l.vaiTro === 'ld' ? ' <span class="nhan">LĐ</span>' : ''}</td><td>${esc(l.cong || '—')}</td><td>${esc(l.taiKhoan || '—')}</td><td>${l.tb ? 'TB ' + esc(l.tb) : '—'}</td>` +
        `<td>${esc(l.buoc || '—')}</td><td class="dai">${esc(txt)}${l.ghiChu ? ' – ' + esc(l.ghiChu) : ''}</td>` +
        `<td><button class="nut" data-luong="${esc(l.ten)}">Hiện cửa sổ</button></td></tr>`;
    }).join(''));
    const ds = $('dsPhien');
    if (!ds.contains(document.activeElement) || document.activeElement.tagName !== 'SELECT') ghi(ds, A.luong.map((l) => {
      const [txt, mau] = TT_LUONG[l.trangThai] || [l.trangThai, ''];
      const o = (v, t) => `<option value="${v}"${l.vaiTro === v ? ' selected' : ''}>${t}</option>`;
      return `<div class="phien" title="${esc([l.taiKhoan, l.ghiChu].filter(Boolean).join(' – '))}"><span class="cham ${mau}"></span><b>${esc(l.ten)}</b><span class="tt">${esc(txt)}</span>` +
        `<select data-vaitro="${esc(l.ten)}"${l.chay ? ' disabled' : ''} title="Lãnh đạo: luồng này đăng nhập tài khoản lãnh đạo, tự ký duyệt và chuyển hồ sơ sang bước 4">${o('cv', 'Chuyên viên')}${o('ld', 'Lãnh đạo')}</select>` +
        `<button class="nut" data-luong="${esc(l.ten)}">${l.trangThai === 'chua-mo' || l.trangThai === 'loi' ? 'Mở' : 'Hiện'}</button></div>`;
    }).join(''));
    const so = $('soChrome');
    if (document.activeElement !== so) so.value = A.luong.length;
    so.max = A.luongToiDa;
    $('nutBot').disabled = A.luong.length <= 1;
    $('nutThem').disabled = $('nutThemMo').disabled = A.luong.length >= A.luongToiDa;
    // mỗi Chrome VBDLIS tốn khoảng 0,6 GB RAM
    const chua = A.luong.filter((l) => l.trangThai === 'chua-mo').length;
    const duoc = Math.max(0, Math.floor((A.ramTrong - 1) / 0.6));
    $('goiYRam').textContent = `RAM trống ${String(A.ramTrong).replace('.', ',')} GB – mở thêm được khoảng ${duoc} Chrome${chua > duoc ? ' (nhiều hơn máy sẽ chậm)' : ''}`;
  }
  $('dsPhien').addEventListener('change', async (e) => {
    const s = e.target.closest('select[data-vaitro]');
    if (!s) return;
    s.blur();
    await lenh('vaiTroLuong', { ten: s.dataset.vaitro, vaiTro: s.value });
    daGhi.delete($('dsPhien'));
    if (A) veLuong();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-luong]');
    if (b) lenh('hienLuong', { ten: b.dataset.luong });
  });

  function veKiemTra() {
    const kt = A.duLieu.kiemTra || [];
    $('soKt').textContent = kt.length;
    const lop = { 'loi-cung': 'muc-loi', 'canh-bao': 'muc-canh', 'chuan-hoa': 'muc-chuan' };
    const ten = { 'loi-cung': '× Lỗi cứng', 'canh-bao': '▲ Cảnh báo', 'chuan-hoa': '≈ Chuẩn hoá' };
    ghi($('bangKiemTra').tBodies[0], kt.slice(0, 500).map((k) =>
      `<tr><td class="${lop[k.muc] || ''}">${esc(k.ma)}</td><td class="${lop[k.muc] || ''}">${esc(ten[k.muc] || k.muc)}</td><td>${esc(k.so || '')}</td><td>${esc(k.viTri || '')}</td><td class="dai ${lop[k.muc] || ''}">${esc(k.noiDung)}</td></tr>`
    ).join('') || '<tr><td colspan="5" class="mo">Chưa có dữ liệu – chọn file dữ liệu và thư mục TB.</td></tr>');
    const th = A.duLieu.tongHop || {};
    ghi($('tomTatKt'), A.duLieu.file
      ? `<span class="muc-loi">× Lỗi cứng: ${th.loiCung || 0}</span> · <span class="muc-chuan">≈ Chuẩn hoá: ${th.chuanHoa || 0}</span> · <span class="muc-canh">▲ Cảnh báo: ${th.canhBao || 0}</span>`
      : '');
    $('fileDuLieu').textContent = A.duLieu.file || '(chưa chọn)';
    $('thuMucFile').textContent = A.duLieu.thuMucFile || '(chưa chọn)';
  }

  function veTb() {
    const loc = [['tat-ca', 'Tất cả'], ['chua', 'Chưa chạy'], ['do-dang', 'Đang dở'], ['dang', 'Đang làm'], ['xong', 'Xong'], ['cho-ld', 'Chờ LĐ'], ['kiem-tay', 'Cần kiểm tra tay'], ['cho-file', 'Chờ file'], ['bo-qua', 'Lỗi dữ liệu'], ['loi', 'Lỗi lúc chạy'], ['cho-ban', 'Chờ bạn']];
    ghi($('locTb'), loc.map(([k, t]) => {
      const n = k === 'tat-ca' ? A.tb.length : dem(k);
      return `<button class="chip${locTrangThai === k ? ' on' : ''}" data-loc="${k}">${t} (${n})</button>`;
    }).join(''));
    const q = $('timTb').value.trim().toLowerCase();
    const ds = A.tb.filter((t) => (locTrangThai === 'tat-ca' || t.trangThai === locTrangThai) &&
      (!q || String(t.so).toLowerCase().includes(q) || String(t.soBienNhan || '').toLowerCase().includes(q)));
    $('hienTb').textContent = `Hiển thị ${ds.length} / ${A.tb.length} TB`;
    ghi($('bangTb').tBodies[0], ds.slice(0, 2000).map((t) => {
      const [txt, lop] = TT[t.trangThai] || [t.trangThai, ''];
      return `<tr data-so="${esc(t.so)}" class="${lop}${tbChon === t.so ? ' chon' : ''}"><td>${esc(t.so)}</td><td>${esc(t.soBienNhan || '')}</td><td>${esc(txt)}</td>` +
        `<td>${esc(t.buoc || '—')}</td><td>${esc(t.luong || '')}</td><td class="dai">${esc(t.vanDe || '')}</td><td>${esc(t.canhBao || '')}</td><td>${esc(t.luc || '')}</td></tr>`;
    }).join(''));
  }
  $('locTb').addEventListener('click', (e) => {
    const b = e.target.closest('[data-loc]');
    if (!b) return;
    locTrangThai = b.dataset.loc;
    veTb();
  });

  function veChiTiet() {
    const ds = A.chiTiet || [];
    ghi($('bangChiTiet').tBodies[0], ds.map((t) =>
      `<tr data-so="${esc(t.so)}" class="${tbChon === t.so ? 'chon' : ''}"><td>${esc(t.so)}</td><td>${esc(t.soBienNhan || '')}</td><td>${esc(t.nguoiNop || '')}</td><td>${esc(t.soChu)}</td><td>${esc(t.soThua)}</td><td>${esc(t.soFile)}</td><td class="dai">${esc(t.kiemTra || '')}</td></tr>`
    ).join(''));
  }
  $('bangChiTiet').addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-so]');
    if (!tr) return;
    tbChon = tr.dataset.so;
    veChiTiet();
    const j = await lenh('xemTb', { so: tbChon });
    $('chiTiet').textContent = j.ok ? JSON.stringify(j.tb, null, 2) : '';
  });

  function veNhatKy() {
    const dong = (d) => `<div class="${d.muc === 'tin' ? '' : d.muc === 'loi' ? 'loi' : 'canh'}">[${esc(d.luc)}] ${d.luong ? esc(d.luong) + ' ' : ''}${d.tb ? 'TB ' + esc(d.tb) + ': ' : ''}${esc(d.noiDung)}</div>`;
    const nk = $('dsNk');
    const cuoi = nk.scrollTop + nk.clientHeight >= nk.scrollHeight - 20;
    ghi(nk, A.nhatKy.slice(-300).map(dong).join(''));
    if (cuoi) nk.scrollTop = nk.scrollHeight;
    ghi($('dsLoi'), A.loi.slice(-100).map(dong).join(''));
    $('dsLoi').scrollTop = $('dsLoi').scrollHeight;
    ghi($('nkDay'), A.nhatKy.map(dong).join(''));
  }

  function veDieuKhien() {
    const d = A.dieuKhien;
    $('nutChay').disabled = d.dangChay;
    $('nutTamDung').disabled = !d.dangChay;
    $('nutTamDung').textContent = d.tamDung ? '▶ Tiếp tục' : '‖ Tạm dừng';
    $('nutDungAnToan').disabled = !d.dangChay || d.dungNgay;
    $('nutDungAnToan').textContent = d.dungAnToan ? '■ Dừng ngay' : '■ Dừng an toàn';
    const l = d.luotNay || { tong: 0, xong: 0 };
    const pt = l.tong ? Math.round((l.xong / l.tong) * 100) : 0;
    $('thanhTien').style.width = pt + '%';
    $('dongTien').textContent = d.dangChay || l.tong
      ? `${l.xong} / ${l.tong} TB lượt này · ${pt}% · đã chạy ${thoiLuong(d.daChayMs)}${d.conLaiMs ? ' · còn ~' + thoiLuong(d.conLaiMs) : ''}${d.tamDung ? ' · TẠM DỪNG' : ''}${d.dungAnToan ? ' · đang dừng an toàn' : ''}`
      : 'Chưa chạy.';
    const choBan = A.luong.filter((x) => x.trangThai === 'cho-ban');
    $('choBan').hidden = !choBan.length;
    ghi($('choBan'), choBan.map((x) => `⏸ ${esc(x.ten)} đang chờ bạn: ${esc(x.ghiChu || '')} <button class="nut" data-luong="${esc(x.ten)}">Mở cửa sổ ${esc(x.ten)}</button>`).join('<br>'));
    $('tongKet').textContent = `Tổng ${A.tb.length} TB · ✓ ${dem('xong')} · ● ${dem('cho-ld')} · ▲ ${dem('kiem-tay')} · × ${dem('loi')} · Chờ ${dem('chua') + dem('do-dang')} · ⊢ ${dem('dang')}`;
  }

  function veCaiDat() {
    const f = $('formCaiDat');
    if (f.contains(document.activeElement)) return; // đang sửa thì không ghi đè
    for (const [k, v] of Object.entries(A.caiDat || {})) if (f.elements[k]) { if (f.elements[k].type === 'checkbox') f.elements[k].checked = !!v; else f.elements[k].value = v; }
  }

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
    if (!A) return;
    veTong();
    veLuong();
    veKiemTra();
    veTb();
    veChiTiet();
    veNhatKy();
    veDieuKhien();
    veCaiDat();
    if (A.luong.some((x) => x.trangThai === 'cho-ban')) bip();
  }

  // ---- kết nối ----
  function noi() {
    const es = new EventSource('/api/su-kien?t=' + encodeURIComponent(MA));
    es.addEventListener('anh', (e) => {
      A = JSON.parse(e.data);
      $('ketNoi').textContent = 'đã nối';
      $('ketNoi').className = 'ketnoi on';
      ve();
    });
    es.addEventListener('thoat', () => {
      document.body.innerHTML = '<p style="padding:20px">App đã thoát. Có thể đóng cửa sổ này.</p>';
      es.close();
    });
    es.onerror = () => {
      $('ketNoi').textContent = 'mất kết nối – đang nối lại…';
      $('ketNoi').className = 'ketnoi';
    };
  }
  if (!MA) document.body.innerHTML = '<p style="padding:20px">Mở app bằng “VBDLIS Tự Động.exe”.</p>';
  else noi();
})();
