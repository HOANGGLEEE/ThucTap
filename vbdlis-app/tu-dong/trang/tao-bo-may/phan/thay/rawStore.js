  // [app] tiện ích: const rawStore = chrome.storage.local. App: bộ nhớ trong trang (VT_MEM) + app qua cầu nối:
  //   'tbStage@bl' (dấu mọi TB)  → vt-dau { tb, dau } cho từng TB đổi;  'tbData@bl' (dữ liệu TB) → vt-du-lieu { tb, sua[, moi] } cho từng TB đổi;
  //   VT_GHI → vt-luu-ghi { khoa, giaTri } (đọc lần đầu bằng vt-luu-doc); khóa khác (tbCur, tbTab, tbDone, scanQ, tbOpts…) chỉ trong trang.
  // get trả BẢN SAO (các hàm của tiện ích sửa rồi set lại – so với bản cũ mới biết TB nào đổi)
  const VT_MEM = {};
  const VT_GHI = ['tbRecv@bl', 'tbBlSkip', 'vtFileBo'];
  const VT_K_STAGE = 'tbStage@bl';
  const VT_K_DATA = 'tbData@bl';
  const vtSent = { dau: {}, data: {} }; // tb → [json đã gửi app] (batDau: bản app gửi lại trễ không ghi đè bản mới trong trang)
  const vtNoteSent = (kind, tb, json) => {
    const l = (vtSent[kind][tb] = vtSent[kind][tb] || []);
    l.push(json);
    if (l.length > 30) l.splice(0, l.length - 30);
  };
  const vtAns = (r, what) => {
    if (r && r.ok !== false) return;
    VT.loiGhi = `${what}: ${(r && (r.why || r.error)) || 'app không trả lời'}`;
    try {
      console.warn('[VBDLIS Tự Động]', VT.loiGhi);
    } catch (e) {}
  };
  async function vtGhi(k, v) {
    const cu = VT_MEM[k];
    if (v === undefined) delete VT_MEM[k];
    else VT_MEM[k] = vtClone(v);
    if (k === VT_K_STAGE) {
      const a = cu || {};
      const b = v || {};
      for (const tb of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const ja = vtJson(a[tb]);
        const jb = vtJson(b[tb]);
        if (ja === jb) continue;
        vtNoteSent('dau', tb, jb);
        vtAns(await vtGui('vt-dau', { tb, dau: b[tb] === undefined ? null : vtClone(b[tb]) }), `lưu dấu TB ${tb}`);
      }
      return;
    }
    if (k === VT_K_DATA) {
      const a = new Map((cu || []).map((x) => [String(x.tb), x]));
      for (const x of v || []) {
        const tb = String(x.tb);
        const o = a.get(tb);
        const jb = vtJson(x);
        if (o && vtJson(o) === jb) continue;
        vtNoteSent('data', tb, jb);
        if (!o) {
          vtAns(await vtGui('vt-du-lieu', { tb, sua: vtClone(x), moi: true }), `thêm TB ${tb}`);
          continue;
        }
        const sua = {};
        for (const f of new Set([...Object.keys(o), ...Object.keys(x)])) if (vtJson(o[f]) !== vtJson(x[f])) sua[f] = x[f] === undefined ? null : vtClone(x[f]);
        if (Object.keys(sua).length) vtAns(await vtGui('vt-du-lieu', { tb, sua }), `lưu dữ liệu TB ${tb}`);
      }
      return;
    }
    if (VT_GHI.includes(k) && vtJson(cu) !== vtJson(v)) vtAns(await vtGui('vt-luu-ghi', { khoa: k, giaTri: v === undefined ? null : vtClone(v) }), `lưu ${k}`);
  }
  const rawStore = {
    get: async (keys) => {
      const ks = keys == null ? Object.keys(VT_MEM) : typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      const out = {};
      for (const k of ks) {
        if (!(k in VT_MEM) && VT_GHI.includes(k) && !VT.docRoi[k]) {
          VT.docRoi[k] = 1; // đọc từ app một lần mỗi trang
          const r = await vtGui('vt-luu-doc', { khoa: k });
          if (r && r.ok && r.giaTri != null && !(k in VT_MEM)) VT_MEM[k] = vtClone(r.giaTri);
        }
        if (k in VT_MEM) out[k] = vtClone(VT_MEM[k]);
        else if (keys && typeof keys === 'object' && !Array.isArray(keys) && keys[k] !== undefined) out[k] = keys[k];
      }
      return out;
    },
    set: async (obj) => {
      for (const [k, v] of Object.entries(obj || {})) await vtGhi(k, v);
    },
    remove: async (keys) => {
      for (const k of [].concat(keys || [])) await vtGhi(k, undefined);
    },
    getKeys: async () => Object.keys(VT_MEM),
  };
