'use strict';
// [app] 06.12-05 Kính lỏng (Liquid Glass) – phần chuyển động, không đụng app.js:
//  1. ánh sáng trên nút kính chạy theo con trỏ chuột (Apple: kính “interactive” phản ứng với con trỏ);
//  2. giọt kính chọn trang (Điều khiển / Dữ liệu / Nhật ký / Cài đặt) trượt sang trang mới thay vì nhảy.
// Lỗi ở đây chỉ làm mất hiệu ứng, bảng điều khiển vẫn chạy bình thường.
(() => {
  const NHAN = '.nut, .tab button, .doan button, .the-dot, .chu-giai button, .tang button';
  let cho = 0, el = null, x = 0, y = 0;
  document.addEventListener('pointermove', (e) => {
    const t = e.target instanceof Element ? e.target.closest(NHAN) : null;
    if (el && el !== t) el.classList.remove('soi');
    el = t;
    if (!t) return;
    x = e.clientX; y = e.clientY;
    if (cho) return;
    cho = requestAnimationFrame(() => {
      cho = 0;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${Math.round(x - r.left)}px`);
      el.style.setProperty('--my', `${Math.round(y - r.top)}px`);
      el.classList.add('soi');
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (el) el.classList.remove('soi'); el = null; });

  const tabs = document.getElementById('tabs');
  if (tabs) {
    const dat = () => {
      const b = tabs.querySelector('button[aria-selected="true"]');
      if (!b || !b.offsetWidth) return;
      tabs.style.setProperty('--giot-x', `${b.offsetLeft}px`);
      tabs.style.setProperty('--giot-w', `${b.offsetWidth}px`);
      tabs.classList.add('giot');
    };
    new MutationObserver(dat).observe(tabs, { subtree: true, attributes: true, attributeFilter: ['aria-selected'], childList: true, characterData: true });
    new ResizeObserver(dat).observe(tabs);
    dat();
  }
})();

// 3. Mép kính bẻ cong hình phía sau như thấu kính (hộp hỏi, menu, ngăn TB khi nó nằm đè lên bảng).
//    Mỗi khối có bộ lọc SVG riêng đúng kích thước của nó: mép lấy hình từ phía trong ra (khúc xạ), giữa nhoè mờ.
//    Bộ lọc phải gắn bằng style trên chính khối: viết url(#…) trong app.css thì Chrome không tìm thấy bộ lọc.
//    Windows tắt “Transparency effects” → không làm gì (app.css cho khung đặc).
(() => {
  if (!window.ResizeObserver || matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  const NS = 'http://www.w3.org/2000/svg';
  const kho = document.createElementNS(NS, 'svg');
  kho.setAttribute('width', '0'); kho.setAttribute('height', '0'); kho.setAttribute('aria-hidden', 'true');
  kho.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.append(kho);
  const anh = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
  // mep: bề rộng dải mép bẻ cong, luc: độ lệch, mo: độ nhoè phần giữa, bao: thêm vào sau bộ lọc
  const KIEU = [
    { chon: 'dialog', mep: 22, luc: 64, mo: 14, bao: 'saturate(190%)' },
    { chon: '#menu', mep: 14, luc: 40, mo: 10, bao: 'saturate(180%)' },
    { chon: '#ngan', mep: 20, luc: 56, mo: 12, bao: 'saturate(180%)', chiKhiDe: true },
  ];
  let dem = 0;
  const lam = (el, k) => {
    if (k.chiKhiDe && !/^(absolute|fixed)$/.test(getComputedStyle(el).position)) {
      if (el.dataset.kinh) { el.style.removeProperty('backdrop-filter'); el.style.removeProperty('-webkit-backdrop-filter'); delete el.dataset.kinh; }
      return;
    }
    const W = el.offsetWidth, H = el.offsetHeight;
    if (W < 40 || H < 30) return;
    const khoa = `${W}x${H}`;
    if (el.dataset.kinh === khoa) return;
    const B = Math.min(k.mep, Math.floor(Math.min(W, H) / 4));
    const R = Math.max(6, Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16, H / 2) - B / 2);
    // bản đồ lệch: đỏ = ngang, xanh = dọc; xám giữa = đứng yên; mép đỏ/xanh kéo hình từ trong ra
    const banDo = `<svg xmlns='${NS}' width='${W}' height='${H}'><defs>` +
      `<linearGradient id='r' x1='0' x2='1'><stop offset='0' stop-color='#f00'/><stop offset='1' stop-color='#000'/></linearGradient>` +
      `<linearGradient id='b' x1='0' x2='0' y1='0' y2='1'><stop offset='0' stop-color='#00f'/><stop offset='1' stop-color='#000'/></linearGradient>` +
      `<filter id='m' x='-10%' y='-10%' width='120%' height='120%'><feGaussianBlur stdDeviation='${(B / 2.5).toFixed(1)}'/></filter></defs>` +
      `<rect width='${W}' height='${H}' fill='#000'/><rect width='${W}' height='${H}' fill='url(#r)'/>` +
      `<rect width='${W}' height='${H}' fill='url(#b)' style='mix-blend-mode:screen'/>` +
      `<rect x='${B}' y='${B}' width='${W - 2 * B}' height='${H - 2 * B}' rx='${R.toFixed(1)}' fill='#808080' filter='url(#m)'/></svg>`;
    // mặt nạ phần giữa (nhoè mờ), mép để trống cho hình bẻ cong hiện ra
    const giua = `<svg xmlns='${NS}' width='${W}' height='${H}'><defs>` +
      `<filter id='m' x='-10%' y='-10%' width='120%' height='120%'><feGaussianBlur stdDeviation='${(B / 3).toFixed(1)}'/></filter></defs>` +
      `<rect x='${B}' y='${B}' width='${W - 2 * B}' height='${H - 2 * B}' rx='${R.toFixed(1)}' fill='#fff' filter='url(#m)'/></svg>`;
    if (!el.dataset.kinhId) el.dataset.kinhId = `kinh-${++dem}`;
    const id = el.dataset.kinhId;
    let f = kho.querySelector(`#${id}`);
    if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; kho.append(f); }
    for (const [a, v] of Object.entries({ x: 0, y: 0, width: W, height: H, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(a, v);
    f.innerHTML =
      `<feImage href="${anh(banDo)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="m"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="m" scale="${k.luc}" xChannelSelector="R" yChannelSelector="B" result="lech"/>` +
      `<feGaussianBlur in="lech" stdDeviation="1.2" result="mep"/>` +
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${k.mo}" edgeMode="duplicate" result="nhoe"/>` +
      `<feImage href="${anh(giua)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="k"/>` +
      `<feComposite in="nhoe" in2="k" operator="in" result="giua"/>` +
      `<feMerge><feMergeNode in="mep"/><feMergeNode in="giua"/></feMerge>`;
    const loc = `url("#${id}") ${k.bao}`;
    el.style.setProperty('-webkit-backdrop-filter', loc);
    el.style.setProperty('backdrop-filter', loc);
    el.dataset.kinh = khoa;
  };
  const ds = [];
  const ro = new ResizeObserver((muc) => {
    for (const m of muc) { const d = ds.find((x) => x.el === m.target); if (d) { try { lam(d.el, d.k); } catch { /* chỉ mất hiệu ứng */ } } }
  });
  for (const k of KIEU) for (const el of document.querySelectorAll(k.chon)) { ds.push({ el, k }); ro.observe(el, { box: 'border-box' }); }
  let cho = 0;
  addEventListener('resize', () => {
    if (cho) return;
    cho = requestAnimationFrame(() => { cho = 0; for (const d of ds) if (d.k.chiKhiDe) { try { lam(d.el, d.k); } catch { /* chỉ mất hiệu ứng */ } } });
  });
})();

// 4. Đèn kính: rê chuột trên một khối kính (các bước, bảng, nhật ký, ngăn TB…) → vầng sáng chạy theo con trỏ,
//    mép kính gần con trỏ sáng lên. Một lớp mỏng #den-kinh đặt đè lên khối, không bắt chuột, không chen vào nội dung.
//    06.12-06: đi theo khối cả khi cuộn bằng con lăn (chuột đứng yên) và khi bảng tự đổi; chỉ vẽ trong phần khối đang thấy.
(() => {
  const KHOI = '.buoc, .khung, .ngan';
  const den = document.createElement('div');
  den.id = 'den-kinh';
  den.setAttribute('aria-hidden', 'true');
  document.body.append(den);
  let khoi = null, cuon = [], x = -1, y = -1, cho = 0, nhip = 0;
  const tat = () => {
    khoi = null; cuon = [];
    den.classList.remove('on');
    if (nhip) { clearInterval(nhip); nhip = 0; }
  };
  const chonKhoi = (t) => {
    if (t === khoi) return;
    khoi = t; cuon = [];
    if (!t) return;
    den.style.borderRadius = getComputedStyle(t).borderRadius;
    // các khung cuộn / cắt chứa khối: vầng sáng không được tràn ra ngoài phần đang thấy
    for (let a = t.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (/auto|scroll|hidden|clip/.test(`${cs.overflowX} ${cs.overflowY}`)) cuon.push(a);
    }
  };
  const ve = () => {
    cho = 0;
    if (!khoi || !khoi.isConnected || !khoi.offsetWidth) { tat(); return; }
    const r = khoi.getBoundingClientRect();
    let tr = 0, tt = 0, du = innerHeight, ph = innerWidth;
    for (const c of cuon) {
      const q = c.getBoundingClientRect();
      tr = Math.max(tr, q.left); tt = Math.max(tt, q.top); du = Math.min(du, q.bottom); ph = Math.min(ph, q.right);
    }
    if (du <= r.top || tt >= r.bottom || ph <= r.left || tr >= r.right) { tat(); return; }
    den.style.width = `${Math.round(r.width)}px`;
    den.style.height = `${Math.round(r.height)}px`;
    den.style.transform = `translate(${Math.round(r.left)}px, ${Math.round(r.top)}px)`;
    den.style.clipPath = `inset(${Math.max(0, Math.round(tt - r.top))}px ${Math.max(0, Math.round(r.right - ph))}px ` +
      `${Math.max(0, Math.round(r.bottom - du))}px ${Math.max(0, Math.round(tr - r.left))}px)`;
    den.style.setProperty('--x', `${Math.round(x - r.left)}px`);
    den.style.setProperty('--y', `${Math.round(y - r.top)}px`);
    den.classList.add('on');
    if (!nhip) nhip = setInterval(theoLai, 400);
  };
  const hen = () => { if (!cho) cho = requestAnimationFrame(ve); };
  // sau khi cuộn hoặc khi bảng tự đổi: tìm lại khối đang nằm dưới con trỏ rồi đặt lại vầng sáng
  const theoLai = () => {
    if (x < 0) { tat(); return; }
    const e = document.elementFromPoint(x, y);
    const t = e ? e.closest(KHOI) : null;
    if (!t) { tat(); return; }
    chonKhoi(t);
    hen();
  };
  document.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    const t = e.target instanceof Element ? e.target.closest(KHOI) : null;
    if (!t) { tat(); return; }
    chonKhoi(t);
    hen();
  }, { passive: true });
  addEventListener('scroll', () => { if (khoi) theoLai(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (khoi) theoLai(); });
  document.documentElement.addEventListener('pointerleave', () => { x = -1; tat(); });
  addEventListener('blur', tat);
})();
