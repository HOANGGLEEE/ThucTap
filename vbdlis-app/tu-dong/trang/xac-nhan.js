// App VBDLIS Tự Động – “Chạy có xác nhận”: chốt hỏi bạn ngay trước nút quan trọng (Lưu hồ sơ, Lưu đơn, Cập nhật, Kết ISO, Thực thi…).
// window.__vtXacNhan({ tb, nut, ktra, luc }) → '' = được bấm · 'dung' = bạn bấm “Dừng TB này”. Công tắc tắt → trả '' ngay.
//   ktra(): hàm dừng của lần chạy (ném lỗi khi bạn bấm ■ Dừng / ‖ Tạm dừng); luc(): lúc gần nhất bạn bấm / gõ trên trang (ms).
// App giữ câu trả lời (bảng điều khiển hoặc thanh vàng trên trang): trang chỉ hỏi lại mỗi 0,5 giây, nên trang tải lại / app tắt lúc đang chờ thì
// chưa có gì được bấm. Gọi TRƯỚC mọi dấu “đã bấm” và trước các lần kiểm tra cuối (chờ xong, bộ máy kiểm tra lại rồi mới bấm).
(() => {
  'use strict';
  const HOP = 'vbdlis-xac-nhan-host';
  const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
  const boHop = () => {
    const h = document.getElementById(HOP);
    if (h) h.remove();
  };
  boHop(); // thanh của lần trước (bộ máy cũ)

  // thanh vàng ở mép trên trang: câu hỏi + 2 nút. Chỉ nhận cú bấm thật của bạn, sau khi con trỏ đã ở trên thanh 0,4 giây (cửa sổ vừa bật ra
  // dưới con trỏ thì cú bấm đang dở không tính)
  const veHop = (cau, tra) => {
    boHop();
    const h = document.createElement('div');
    h.id = HOP;
    h.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;';
    const r = h.attachShadow({ mode: 'closed' });
    r.innerHTML = `<style>
      .h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;max-width:min(900px,92vw);padding:10px 14px;border:2px solid #b45309;border-radius:10px;background:#fef3c7;color:#1f2937;font:600 14px/1.4 "Segoe UI",Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)}
      .c{flex:1 1 260px}
      small{display:block;font-weight:400;color:#57534e}
      button{font:600 14px "Segoe UI",Arial,sans-serif;padding:7px 14px;border-radius:7px;border:1px solid #166534;background:#15803d;color:#fff;cursor:pointer}
      button.d{border-color:#991b1b;background:#fff;color:#991b1b}
      button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
    </style><div class="h" role="alertdialog" aria-label="Chạy có xác nhận"><div class="c"></div><button class="o">Cho bấm</button><button class="d">Dừng TB này</button></div>`;
    const c = r.querySelector('.c');
    c.textContent = cau;
    const nho = document.createElement('small');
    c.append(nho);
    let vao = 0;
    const hop = r.querySelector('.h');
    hop.addEventListener('pointerenter', () => (vao = performance.now()));
    hop.addEventListener('pointerleave', () => (vao = 0));
    const bam = (v) => (e) => {
      if (!e.isTrusted || !vao || performance.now() - vao < 400) return;
      tra(v);
      nho.textContent = v === 'cho' ? 'đã cho bấm…' : 'đang dừng TB này…';
    };
    r.querySelector('.o').addEventListener('click', bam('cho'));
    r.querySelector('.d').addEventListener('click', bam('dung'));
    document.documentElement.append(h);
    return (t) => {
      if (nho.textContent !== t) nho.textContent = t;
    };
  };

  window.__vtXacNhan = async ({ tb = '', nut, ktra, luc }) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    let traLoi = ''; // bạn vừa bấm trên thanh
    const gui = (them) =>
      Promise.race([chrome.runtime.sendMessage({ type: 'vt-xac-nhan', id, tb: String(tb), nut: String(nut), ...them }), ngu(8000).then(() => ({ mat: 1 }))]).catch(() => ({ mat: 1 }));
    let nho = null;
    try {
      for (;;) {
        ktra();
        const r = (await gui(traLoi ? { tl: traLoi } : {})) || { mat: 1 };
        ktra();
        if (r.ok && (r.tl === 'cho' || r.tl === 'dung')) {
          traLoi = r.tl;
          break;
        }
        if (!nho) nho = veHop(`${r.cau || `Sắp bấm “${nut}”`}`, (v) => (traLoi = v));
        if (r.ok && !traLoi) nho('Xem trang rồi chọn – đừng tự bấm nút đó trên trang.');
        else if (!r.ok) nho(`Chưa nối được với app (${r.error || 'không trả lời'}) – chưa bấm gì; xem bảng điều khiển của app.`);
        await ngu(500);
      }
      boHop();
      // bạn vừa bấm / gõ trên trang → chờ bạn ngưng tay 2,2 giây (như các lần kiểm tra cuối của bộ máy)
      while (nho && luc && Date.now() - luc() < 2200) {
        ktra();
        await ngu(200);
      }
      return traLoi === 'dung' ? 'dung' : '';
    } catch (e) {
      gui({ bo: 1 }); // lần chạy dừng → app thôi hỏi
      throw e;
    } finally {
      boHop();
    }
  };
})();
