#!/usr/bin/env python3
"""Đổi Excel “BIEU 01” của XÃ BẮC LŨNG sang du-lieu.csv cho tiện ích Chrome “VBDLIS Điền Nhanh” (01/12).

  python -I bac_lung_csv.py --excel "<file.xlsx>" [--sheet "<tên sheet>"] [--out "<thư mục ra>"] [--buoc4]

Cột BIEU 01 (hàng tiêu đề thường là hàng 1 – tìm trong 10 hàng đầu; hàng trống bỏ qua; ô gộp lấy giá trị ô đầu):
  Mã xã | Tình trạng | Stt | Số TB | Ngày | Tháng | Họ tên | CCCD | Địa chỉ thường trú | Số tờ | Số thửa | Thôn |
  Địa chỉ thửa đất | Diện tích | Loại đất | Nguồn gốc sử dụng | Tên file pdf | Check trùng tên file (cột R, có thể không có)

Cách đổi (đúng như bản đã chạy 01/12, sheet “Em Huyền”):
  - mỗi chủ (số CCCD) = một hồ sơ, theo thứ tự xuất hiện; mã TB = Số TB của thửa đầu tiên; Ghi chú ghi Số TB từng thửa;
  - hàng Người nộp (họ tên, CCCD, địa chỉ thường trú, Giấy tờ “Đơn đăng ký+GT”, Phường/Xã, Quy trình XA_KH2959, Cần xem),
    hàng Chủ 1 (năm sinh + giới tính suy từ số CCCD, Căn cước công dân, nơi cấp Cục Cảnh sát…), các hàng Thửa k;
  - thửa: MĐSD theo Loại đất, Nguồn gốc “Nhà nước giao đất không thu tiền sử dụng đất”, Thời hạn “50 năm kể từ ngày cấp
    Giấy chứng nhận”, Địa chỉ = Địa chỉ thửa đất; Số biên nhận để trống (tiện ích 1.22.8+ tự gõ KH 2959.07498.<tờ>.<thửa>-… ở bước 1);
  - cột R “Thửa đất đã tồn tại” → không nhập thửa đó (chủ không còn thửa nào → không lập hồ sơ); “Scan thiếu” → vẫn nhập,
    ghi Cần xem; cùng họ tên mà khác CCCD → Cần xem;
  - Mã xã chỉ nhận 07498 (Bắc Lũng): mã khác, thiếu Số TB / Họ tên / CCCD, thửa nhập thiếu Số tờ / Số thửa / Diện tích /
    Loại đất, Số TB trùng → báo lỗi (số dòng Excel), KHÔNG ghi file.
--buoc4 (mặc định TẮT – không bật thì file ra y như cũ): hồ sơ của mọi TB ĐÃ CÓ trên VBDLIS (đang ở bước 4) → CSV thêm cột
  “Tiến độ” ngay sau cột “Dòng” (đúng thứ tự cột tiện ích tự xuất), hàng Người nộp mọi TB ghi “◐ Bước 4 – hồ sơ đã có trên
  VBDLIS”, hàng Chủ / Thửa để trống; phiếu kiểm tra ghi rõ – tiện ích không tiếp nhận lại các TB này.
Ghi <out>/du-lieu.csv (UTF-16 + Tab + CRLF, ô số dạng ="…" – như nút “⬇ Xuất CSV” của tiện ích; file cũ khác → .bak) và
<out>/phieu-kiem-tra.txt. Mặc định <out> = <thư mục người dùng>\\Downloads\\data\\Bắc Lũng - <tên sheet> (<dd.mm>).
Màn hình chỉ in số đếm, số TB, số dòng Excel – không in họ tên, CCCD, địa chỉ.
Mã thoát: 0 xong; 1 dữ liệu lỗi (chưa ghi gì); 2 sai tham số / không mở được file.
"""
import argparse
import collections
import datetime
import os
import re
import shutil
import sys
import unicodedata

# ---- giá trị chung Bắc Lũng (người dùng chốt 01/12 – cùng hằng K.bl.C của tiện ích) ----
MA_XA = {'07498': 'Xã Bắc Lũng (xã Yên Sơn - huyện Lục Nam cũ)'}  # mã xã → mục Phường/Xã trên VBDLIS; mã khác: lỗi
QUY_TRINH = 'XA_KH2959'
GIAY_TO = 'Đơn đăng ký+GT'
MDSD = {'LUC': 'LUC'}  # tiện ích Bắc Lũng mới chọn được LUC
NGUON_GOC = 'Nhà nước giao đất không thu tiền sử dụng đất'
THOI_HAN = '50 năm kể từ ngày cấp Giấy chứng nhận'
LOAI_GIAY_TO = 'Căn cước công dân'
NOI_CAP = 'Cục Cảnh sát Quản lý hành chính về TTXH'
R_TON_TAI = 'Thửa đất đã tồn tại'  # cột R: thửa đã có trên VBDLIS → không nhập
R_THIEU = 'Scan thiếu'  # cột R: vẫn nhập, hồ sơ cần xem
TINH_TRANG = 'CHUACOGIAY'
COLS = ['TB', 'Dòng', 'Họ tên', 'Năm sinh', 'Giới tính', 'Loại giấy tờ', 'Số giấy tờ', 'Nơi cấp', 'Số tờ', 'Số thửa', 'Diện tích',
        'MĐSD', 'Nguồn gốc', 'Thời hạn', 'Địa chỉ', 'Số biên nhận', 'Địa chỉ tài sản', 'Giấy tờ', 'Ghi chú', 'Phường/Xã',
        'Quy trình', 'Cần xem']
TIEN_DO = 'Tiến độ'  # --buoc4: cột này đứng ngay sau “Dòng” (như XL_COLS của tiện ích)
TIEN_DO_B4 = '◐ Bước 4 – hồ sơ đã có trên VBDLIS'  # --buoc4: ô Tiến độ hàng Người nộp của mọi TB
# cột Excel BIEU 01: khóa → tên cột (so tên đã bỏ dấu, chữ thường, bỏ ký hiệu – “Ngày ”, “(Check trùng tên file)” vẫn nhận)
XCOL = {'ma': 'Mã xã', 'tinhTrang': 'Tình trạng', 'tb': 'Số TB', 'hoTen': 'Họ tên', 'cccd': 'CCCD',
        'diaChi': 'Địa chỉ thường trú', 'soTo': 'Số tờ', 'soThua': 'Số thửa', 'thon': 'Thôn', 'diaChiThua': 'Địa chỉ thửa đất',
        'dienTich': 'Diện tích', 'loaiDat': 'Loại đất', 'nguonGoc': 'Nguồn gốc sử dụng', 'file': 'Tên file pdf',
        'r': 'Check trùng tên file'}
BAT_BUOC = ('ma', 'tb', 'hoTen', 'cccd', 'diaChi', 'soTo', 'soThua', 'diaChiThua', 'dienTich', 'loaiDat')
KHOA_DONG = ('tb', 'hoTen', 'cccd', 'soTo', 'soThua')  # dòng không có ô nào trong số này → không phải dòng thửa


class Loi(Exception):
    """Lỗi báo người dùng – câu không kèm dữ liệu cá nhân."""

    def __init__(self, msg, code=2):
        super().__init__(msg)
        self.code = code


def S(v):
    """Ô Excel → chữ (như bản đã chạy): số nguyên bỏ .0; NBSP / khoảng trắng thừa bỏ."""
    if v is None:
        return ''
    if isinstance(v, float):
        v = round(v, 6)  # sai số dấu phẩy động của Excel (352.79999999999995 → 352.8)
        return str(int(v)) if v.is_integer() else repr(v)
    return re.sub(r'\s+', ' ', str(v).replace(' ', ' ')).strip()


def K(s):
    """Khóa so tên cột: bỏ dấu, đ → d, chữ thường, chỉ giữ chữ / số."""
    t = unicodedata.normalize('NFD', str(s or '')).replace('đ', 'd').replace('Đ', 'D')
    t = ''.join(ch for ch in t if unicodedata.category(ch) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()


def F(s):
    """So chữ có dấu: NFC, chữ thường, khoảng trắng gọn."""
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', s or '')).strip().lower()


def csv_cell(t):
    """Như csvCell của tiện ích: số có 0 đầu / dấu . , / - / từ 12 chữ số và chữ mở đầu = + - @ → ="…"; ô có " → bọc ngoặc kép."""
    t = re.sub(r'[\t\r\n]+', ' ', str(t))
    num = re.fullmatch(r'\d[\d.,/\-]*', t) is not None and (re.match(r'0\d', t) or re.search(r'[.,/\-]', t) or len(t) >= 12)
    formula = re.match(r'[=+\-@]', t) is not None
    if (num or formula) and len(t) <= 250:
        return '="' + t.replace('"', '""') + '"'
    if formula:
        return ' ' + t
    return '"' + t.replace('"', '""') + '"' if '"' in t else t


def cccd_info(so):
    """CCCD 12 số → (năm sinh, giới tính): chữ số thứ 4 = 0 nam / 1 nữ 19xx, 2 nam / 3 nữ 20xx; số 5–6 = năm. Không suy được → ('', '')."""
    d = re.sub(r'\D', '', so)
    if len(d) != 12 or int(d[3]) > 3:
        return '', ''
    g = int(d[3])
    return ('19' if g < 2 else '20') + d[4:6], ('Nam' if g % 2 == 0 else 'Nữ')


def ds(rows, n=12):
    """Số dòng Excel gọn: “dòng 5–7, 10, 12 …”."""
    rows = sorted(set(rows))
    parts, i = [], 0
    while i < len(rows):
        j = i
        while j + 1 < len(rows) and rows[j + 1] == rows[j] + 1:
            j += 1
        parts.append(str(rows[i]) if i == j else f'{rows[i]}–{rows[j]}')
        i = j + 1
    more = f' … ({len(rows)} dòng)' if len(parts) > n else ''
    return 'dòng ' + ', '.join(parts[:n]) + more


def col_name(j):
    s = ''
    j += 1
    while j:
        j, r = divmod(j - 1, 26)
        s = chr(65 + r) + s
    return s


# ---------------- đọc Excel ----------------
def doc_bang(ws):
    """Mọi hàng của sheet (danh sách giá trị, hàng i ↔ dòng Excel i + 1); ô gộp → mọi ô trong vùng lấy giá trị ô đầu."""
    rows = [list(r) for r in ws.iter_rows(min_row=1, min_col=1, max_row=ws.max_row, max_col=ws.max_column, values_only=True)]
    for rg in ws.merged_cells.ranges:
        v = ws.cell(rg.min_row, rg.min_col).value
        for r in range(rg.min_row, min(rg.max_row, len(rows)) + 1):
            row = rows[r - 1]
            for c in range(rg.min_col, min(rg.max_col, len(row)) + 1):
                row[c - 1] = v
    return rows


def tim_tieu_de(rows, ten):
    """Hàng tiêu đề BIEU 01 trong 10 hàng đầu → (chỉ số hàng, {khóa: chỉ số cột}); không thấy → Loi."""
    best = (0, -1, {})
    want = {K(lab): k for k, lab in XCOL.items()}
    for i, r in enumerate(rows[:10]):
        cols, dup = {}, collections.defaultdict(list)
        for j, v in enumerate(r):
            k = want.get(K(S(v)))
            if k:
                dup[k].append(j)
                cols.setdefault(k, j)
        n = sum(1 for k in BAT_BUOC if k in cols)
        if n == len(BAT_BUOC):
            two = [f'“{XCOL[k]}” (cột {", ".join(col_name(j) for j in js)})' for k, js in dup.items() if len(js) > 1]
            if two:
                raise Loi(f'sheet “{ten}”, dòng {i + 1}: cột ' + '; '.join(two) + ' có hơn một lần – không biết lấy cột nào, sửa tiêu đề')
            return i, cols
        if n > best[0]:
            best = (n, i, cols)
    if best[0] >= 3:
        thieu = ', '.join(f'“{XCOL[k]}”' for k in BAT_BUOC if k not in best[2])
        raise Loi(f'sheet “{ten}”: dòng {best[1] + 1} giống tiêu đề BIEU 01 nhưng thiếu cột {thieu}')
    raise Loi(f'sheet “{ten}”: không thấy hàng tiêu đề BIEU 01 trong 10 dòng đầu (cần các cột '
              + ', '.join(f'“{XCOL[k]}”' for k in BAT_BUOC) + ')')


def mo_sheet(path, sheet):
    """Mở file, chọn sheet (--sheet hoặc sheet DUY NHẤT có tiêu đề BIEU 01) → (tên sheet, các hàng, hàng tiêu đề, cột)."""
    try:
        import openpyxl
    except ImportError:
        raise Loi('thiếu thư viện openpyxl – cài: python -m pip install openpyxl')
    if not os.path.isfile(path):
        raise Loi(f'không thấy file Excel: {path}')
    if not path.lower().endswith(('.xlsx', '.xlsm')):
        raise Loi('chỉ đọc file .xlsx / .xlsm – file .xls thì mở bằng Excel, “Lưu thành” (Save As) kiểu .xlsx rồi chạy lại')
    try:
        wb = openpyxl.load_workbook(path, data_only=True)
    except PermissionError:
        raise Loi('không mở được file Excel (đang bị khóa) – đóng file trong Excel rồi chạy lại')
    except Exception as e:
        raise Loi(f'không đọc được file Excel ({type(e).__name__}) – file hỏng hoặc không phải .xlsx')
    names = ', '.join(f'“{w.title}”' for w in wb.worksheets)
    if sheet:
        ws = next((w for w in wb.worksheets if w.title == sheet), None) or \
            next((w for w in wb.worksheets if F(w.title) == F(sheet)), None)
        if ws is None:
            raise Loi(f'không có sheet “{sheet}” – file có: {names}')
        rows = doc_bang(ws)
        return (ws.title, rows) + tim_tieu_de(rows, ws.title)
    found, why = [], []
    for w in wb.worksheets:
        rows = doc_bang(w)
        try:
            found.append((w.title, rows) + tim_tieu_de(rows, w.title))
        except Loi as e:
            if 'không thấy hàng tiêu đề' not in str(e):
                why.append(str(e))  # sheet gần giống BIEU 01 (thiếu cột / cột lặp) → nói rõ
    if len(found) == 1:
        return found[0]
    if not found:
        raise Loi('; '.join(why) if why else
                  f'không sheet nào có tiêu đề BIEU 01 (cần các cột {", ".join(XCOL[k] for k in BAT_BUOC)}) – file có: {names}')
    raise Loi('nhiều sheet có dạng BIEU 01: ' + ', '.join(f'“{f[0]}”' for f in found) + ' – chọn một bằng --sheet "<tên>"')


def doc_dong(rows, hi, cols):
    """Các dòng thửa sau hàng tiêu đề → (danh sách dòng, số dòng Excel bị bỏ vì không có Số TB / Họ tên / CCCD / Số tờ / Số thửa)."""
    out, bo = [], []
    for i in range(hi + 1, len(rows)):
        r = rows[i]
        cell = lambda k: r[cols[k]] if k in cols and cols[k] < len(r) else None
        d = {k: S(cell(k)) for k in XCOL}
        if not any(d[k] for k in KHOA_DONG):
            if any(S(v) for v in r):
                bo.append(i + 1)
            continue
        so_ = lambda k: isinstance(cell(k), (int, float)) and not isinstance(cell(k), bool)
        d['_row'] = i + 1
        ma = re.sub(r'\D', '', d['ma'])
        d['maSo'] = ma.zfill(5) if 0 < len(ma) < 5 else ma  # ô số 7498 → 07498
        so = re.sub(r'\D', '', d['cccd'])
        d['soPad'] = so_('cccd') and len(so) == 11  # ô dạng số: Excel bỏ mất số 0 đầu → thêm lại
        d['so'] = '0' + so if d['soPad'] else so
        d['tonTai'] = F(d['r']) == F(R_TON_TAI)
        d['thieu'] = F(d['r']) == F(R_THIEU)
        d['rKhac'] = bool(d['r']) and not d['tonTai'] and not d['thieu']
        out.append(d)
    return out, bo


def kiem(dong):
    """Lỗi chặn (không ghi file): mã xã lạ, thiếu ô bắt buộc, Số TB trùng. Trả danh sách câu (chỉ số dòng / mã, không dữ liệu cá nhân)."""
    loi = []
    lech = collections.defaultdict(list)
    for d in dong:
        if d['maSo'] not in MA_XA:
            lech[d['ma'] or '(trống)'].append(d['_row'])
    for m, rs in lech.items():
        loi.append(f'Mã xã “{m}” ở {ds(rs)} – công cụ này chỉ làm xã Bắc Lũng (mã 07498); mã khác chưa có quy trình, '
                   'không đoán – sửa Excel hoặc bỏ các dòng đó')
    ma = sorted({d['maSo'] for d in dong if d['maSo'] in MA_XA})
    if len(ma) > 1:
        loi.append(f'file có nhiều mã xã ({", ".join(ma)}) – mỗi lần đổi một xã, tách sheet')
    for k, lab in (('tb', 'Số TB'), ('hoTen', 'Họ tên'), ('so', 'CCCD (số)')):
        rs = [d['_row'] for d in dong if not d[k]]
        if rs:
            loi.append(f'thiếu {lab} ở {ds(rs)}')
    for k in ('soTo', 'soThua', 'dienTich', 'loaiDat'):
        rs = [d['_row'] for d in dong if not d['tonTai'] and not d[k]]
        if rs:
            loi.append(f'thửa cần nhập thiếu {XCOL[k]} ở {ds(rs)}')
    by = collections.defaultdict(list)
    for d in dong:
        if d['tb']:
            by[d['tb']].append(d['_row'])
    for tb, rs in by.items():
        if len(rs) > 1:
            loi.append(f'Số TB {tb} ghi ở {len(rs)} dòng ({ds(rs)}) – mỗi thửa một Số TB, sửa Excel')
    return loi


# ---------------- đổi sang CSV ----------------
def canh_bao_thua(p, cols, cap):
    """Cảnh báo thêm của một thửa (thêm 01/12 khi làm công cụ dùng lại – chỉ hiện khi Excel có chỗ lạ)."""
    a = []
    if p['loaiDat'].upper() not in MDSD:
        a.append(f'Loại đất “{p["loaiDat"]}” – tiện ích Bắc Lũng mới nhập LUC; Nguồn gốc / Thời hạn đang ghi theo đất nông nghiệp')
    if 'nguonGoc' in cols and p['nguonGoc'] and 'khong thu tien' not in K(p['nguonGoc']):
        a.append(f'Excel ghi nguồn gốc “{p["nguonGoc"]}” – CSV vẫn ghi “{NGUON_GOC}”')
    if 'tinhTrang' in cols and p['tinhTrang'] and K(p['tinhTrang']) != K(TINH_TRANG):
        a.append(f'Tình trạng “{p["tinhTrang"]}” (không phải {TINH_TRANG})')
    if 'file' in cols and p['file']:
        m = re.search(r'_(\d+)_(\d+)-TB', p['file'], re.I)
        z = lambda s: s.lstrip('0') or '0'
        if not m:
            a.append(f'Tên file pdf “{p["file"]}” không theo mẫu …_<tờ>_<thửa>-TB.pdf')
        elif (z(m.group(1)), z(m.group(2))) != (z(p['soTo']), z(p['soThua'])):
            a.append(f'Tên file pdf ghi tờ {m.group(1)} thửa {m.group(2)} – khác cột Số tờ / Số thửa')
    if not p['diaChiThua']:
        a.append('thiếu Địa chỉ thửa đất')
    elif 'thon' in cols and p['thon'] and F(p['thon']) not in F(p['diaChiThua']):
        a.append(f'Thôn “{p["thon"]}” không có trong Địa chỉ thửa đất (tiện ích chọn Tổ dân phố theo địa chỉ thửa)')
    tbs = cap.get((p['soTo'], p['soThua']), [])
    if len(tbs) > 1:
        a.append(f'tờ {p["soTo"]} thửa {p["soThua"]} có ở {len(tbs)} dòng Excel (Số TB {", ".join(tbs)})')
    return a


def chuyen(dong, cols, phuong_xa, buoc4=False):
    """Dòng thửa → (bảng CSV, các dòng phiếu theo TB, số đếm, TB có Cần xem, TB không lập hồ sơ).
    buoc4: thêm cột Tiến độ sau “Dòng”, hàng Người nộp ghi TIEN_DO_B4 (hồ sơ đã có trên VBDLIS – tiện ích không tiếp nhận lại)."""
    i = COLS.index('Dòng') + 1
    cot = COLS[:i] + [TIEN_DO] + COLS[i:] if buoc4 else COLS
    owners = collections.OrderedDict()  # gộp theo CCCD, giữ thứ tự xuất hiện
    for d in dong:
        owners.setdefault(d['so'], []).append(d)
    key_of = {k: v[0]['tb'] for k, v in owners.items()}  # mã TB của hồ sơ = Số TB thửa đầu
    name_groups = collections.defaultdict(list)
    for k, v in owners.items():
        name_groups[F(v[0]['hoTen'])].append(k)
    cap = collections.defaultdict(list)  # (tờ, thửa) → Số TB các dòng (thửa cần nhập)
    for d in dong:
        if not d['tonTai']:
            cap[(d['soTo'], d['soThua'])].append(d['tb'])
    out = [cot]
    st = collections.Counter()
    report, can_tb, bo_ho = [], [], []
    for k, ps in owners.items():
        tb = key_of[k]
        first = ps[0]
        keep = [p for p in ps if not p['tonTai']]
        skip = [p for p in ps if p['tonTai']]
        if not keep:  # mọi thửa đã tồn tại → không có gì để nhập
            bo_ho.append(tb)
            st['bo'] += len(skip)
            continue
        thieu = [p for p in keep if p['thieu']]
        other = [p for p in ps if p['rKhac']]
        ns, gt = cccd_info(k)
        can = []
        if skip:
            can.append('không nhập %d thửa cột R ghi “Thửa đất đã tồn tại”: %s' % (
                len(skip), ', '.join('tờ %s thửa %s (TB %s)' % (p['soTo'], p['soThua'], p['tb']) for p in skip)))
        if thieu:
            can.append('%d thửa cột R ghi “Scan thiếu” – tạm hoãn hồ sơ này tới khi đủ scan' % len(thieu))
        if other:
            can.append('cột R có ghi chú khác: ' + '; '.join(sorted({p['r'] for p in other})))
        same = [o for o in name_groups[F(first['hoTen'])] if o != k]
        if same:
            can.append('cùng họ tên với TB %s nhưng khác số CCCD – kiểm tra (2 người hay ghi sai CCCD)' % ', '.join(key_of[o] for o in same))
        if not ns:
            can.append('số CCCD không suy ra được năm sinh / giới tính')
        # cảnh báo thêm (01/12 – công cụ dùng lại): đặt SAU các câu cũ
        if len({F(p['hoTen']) for p in ps}) > 1:
            can.append('cùng số CCCD mà họ tên khác nhau giữa các dòng (%s) – đang lấy tên dòng %d' % (ds([p['_row'] for p in ps]), first['_row']))
        if first['soPad']:
            can.append('ô CCCD dạng số bị Excel bỏ số 0 đầu – đã thêm')
        if not first['diaChi']:
            can.append('thiếu Địa chỉ thường trú')
        ghi = 'Bắc Lũng – Số TB từng thửa: ' + ', '.join(p['tb'] for p in ps)
        base = dict.fromkeys(cot, '')
        nop = {**base, 'TB': tb, 'Dòng': 'Người nộp', 'Họ tên': first['hoTen'], 'Số giấy tờ': k, 'Địa chỉ': first['diaChi'],
               'Giấy tờ': GIAY_TO, 'Ghi chú': ghi, 'Phường/Xã': phuong_xa, 'Quy trình': QUY_TRINH, 'Cần xem': '; '.join(can)}
        if buoc4:
            nop[TIEN_DO] = TIEN_DO_B4
        chu = {**base, 'Dòng': 'Chủ 1', 'Họ tên': first['hoTen'], 'Năm sinh': ns, 'Giới tính': gt, 'Loại giấy tờ': LOAI_GIAY_TO,
               'Số giấy tờ': k, 'Nơi cấp': NOI_CAP, 'Địa chỉ': first['diaChi']}
        out += [[nop[c] for c in cot], [chu[c] for c in cot]]
        them = []
        for j, p in enumerate(keep, 1):
            extra = canh_bao_thua(p, cols, cap)
            them += ['thửa %d (tờ %s thửa %s): %s' % (j, p['soTo'], p['soThua'], x) for x in extra]
            t = {**base, 'Dòng': 'Thửa %d' % j, 'Số tờ': p['soTo'], 'Số thửa': p['soThua'], 'Diện tích': p['dienTich'],
                 'MĐSD': MDSD.get(p['loaiDat'].upper(), p['loaiDat']), 'Nguồn gốc': NGUON_GOC, 'Thời hạn': THOI_HAN,
                 'Địa chỉ': p['diaChiThua'], 'Cần xem': '; '.join((['Scan thiếu (cột R)'] if p['thieu'] else []) + extra)}
            out.append([t[c] for c in cot])
        st['ho_so'] += 1
        st['thua'] += len(keep)
        st['bo'] += len(skip)
        st['thieu'] += len(thieu)
        if can or them:
            can_tb.append(tb)
        report.append('TB %s: %d thửa nhập%s%s' % (tb, len(keep), ' · bỏ %d thửa đã tồn tại' % len(skip) if skip else '',
                                                   ' · ⚠ %s' % ' | '.join(can + them) if can or them else ''))
    return out, report, st, can_tb, bo_ho


# ---------------- ghi file ----------------
def ghi(out_dir, bang, phieu):
    """Ghi du-lieu.csv (UTF-16 có BOM + Tab + CRLF) và phieu-kiem-tra.txt (UTF-8 có BOM, CRLF). File CSV cũ khác → .bak."""
    csv_path = os.path.join(out_dir, 'du-lieu.csv')
    data = b'\xff\xfe' + ('\r\n'.join('\t'.join(csv_cell(v) for v in r) for r in bang) + '\r\n').encode('utf-16-le')
    bak = False
    try:
        os.makedirs(out_dir, exist_ok=True)
        if os.path.exists(csv_path):
            with open(csv_path, 'rb') as fh:
                if fh.read() != data:
                    shutil.copyfile(csv_path, csv_path + '.bak')
                    bak = True
        with open(csv_path, 'wb') as fh:
            fh.write(data)
        with open(os.path.join(out_dir, 'phieu-kiem-tra.txt'), 'w', encoding='utf-8-sig', newline='') as fh:
            fh.write('\r\n'.join(phieu) + '\r\n')
    except PermissionError:
        raise Loi(f'không ghi được vào {out_dir} – du-lieu.csv / phieu-kiem-tra.txt đang mở (Excel?): đóng file rồi chạy lại')
    except OSError as e:
        raise Loi(f'không ghi được vào {out_dir}: {e.strerror or type(e).__name__}')
    return csv_path, bak


def thu_muc_mac_dinh(sheet):
    ten = re.sub(r'[<>:"/\\|?*]+', '_', sheet).strip(' .') or 'sheet'
    return os.path.join(os.path.expanduser('~'), 'Downloads', 'data',
                        f'Bắc Lũng - {ten} ({datetime.date.today():%d.%m})')


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding='utf-8')
        except Exception:
            pass
    ap = argparse.ArgumentParser(description='Đổi Excel BIEU 01 xã Bắc Lũng → du-lieu.csv cho tiện ích VBDLIS Điền Nhanh.')
    ap.add_argument('--excel', required=True, help='file Excel BIEU 01 (.xlsx)')
    ap.add_argument('--sheet', help='tên sheet (bỏ trống: tự lấy sheet duy nhất có tiêu đề BIEU 01)')
    ap.add_argument('--out', help='thư mục ghi (mặc định Downloads\\data\\Bắc Lũng - <tên sheet> (<dd.mm>))')
    ap.add_argument('--buoc4', action='store_true',
                    help='hồ sơ mọi TB đã có trên VBDLIS (đang ở bước 4): thêm cột “Tiến độ” sau “Dòng”, hàng Người nộp ghi '
                         f'“{TIEN_DO_B4}” – tiện ích không tiếp nhận lại (mặc định tắt: file như cũ)')
    a = ap.parse_args(argv)
    try:
        excel = os.path.abspath(a.excel)
        sheet, rows, hi, cols = mo_sheet(excel, a.sheet)
        dong, bo_dong = doc_dong(rows, hi, cols)
        if not dong:
            raise Loi(f'sheet “{sheet}”: không có dòng thửa nào dưới hàng tiêu đề (dòng {hi + 1})', 1)
        loi = kiem(dong)
        if loi:
            print(f'✗ Excel “{os.path.basename(excel)}”, sheet “{sheet}”: {len(loi)} lỗi – chưa ghi file nào:')
            for x in loi:
                print('  - ' + x)
            print('Sửa Excel rồi chạy lại.')
            return 1
        phuong_xa = MA_XA[dong[0]['maSo']]
        bang, report, st, can_tb, bo_ho = chuyen(dong, cols, phuong_xa, a.buoc4)
        if st['ho_so'] == 0:
            raise Loi('không còn thửa nào để nhập (mọi thửa cột R ghi “Thửa đất đã tồn tại”) – chưa ghi file', 1)
        out_dir = os.path.abspath(a.out) if a.out else thu_muc_mac_dinh(sheet)
        mdsd = ', '.join(sorted({MDSD.get(d['loaiDat'].upper(), d['loaiDat']) for d in dong if not d['tonTai']}))
        phieu = [
            f'PHIẾU KIỂM TRA – chuyển từ Excel “{os.path.basename(excel)}”, sheet “{sheet}” (ngày {datetime.date.today():%d/%m/%Y})',
            'Mỗi chủ (số CCCD) = một hồ sơ; mã TB = Số TB của thửa đầu tiên; Số TB từng thửa ghi ở cột Ghi chú.',
            f'Giá trị chung: Phường/Xã “{phuong_xa}”, Quy trình {QUY_TRINH}, MĐSD {mdsd}, Nguồn gốc “{NGUON_GOC}”, '
            f'Thời hạn “{THOI_HAN}”, Giấy tờ “{GIAY_TO}”.',
            'Năm sinh, giới tính suy từ số CCCD. Số biên nhận để trống (tiện ích tự gõ ở bước 1 theo mẫu KH 2959.07498.<tờ>.<thửa>-…).',
            f'Tổng: {st["ho_so"]} hồ sơ, {st["thua"]} thửa nhập, {st["bo"]} thửa bỏ (đã tồn tại), {st["thieu"]} thửa thiếu scan.',
        ]
        if a.buoc4:
            phieu.append(f'Tiến độ (--buoc4): cột “{TIEN_DO}” hàng Người nộp của cả {st["ho_so"]} TB ghi “{TIEN_DO_B4}” – '
                         'các TB này hồ sơ đã có trên VBDLIS (đang ở bước 4) – tiện ích không tiếp nhận lại.')
        if 'r' not in cols:
            phieu.append('Excel không có cột “Check trùng tên file” (cột R) – không bỏ thửa nào.')
        if bo_dong:
            phieu.append(f'Bỏ qua {len(bo_dong)} dòng không có Số TB / Họ tên / CCCD / Số tờ / Số thửa: {ds(bo_dong)}.')
        if bo_ho:
            phieu.append(f'Không lập hồ sơ cho {len(bo_ho)} chủ có mọi thửa “Thửa đất đã tồn tại”: TB {", ".join(bo_ho)}.')
        phieu.append('Nạp: bảng điền → ô “Xã/Phường” đầu bảng chọn “Xã Bắc Lũng” → Dữ liệu → “Mở file CSV…” → du-lieu.csv → '
                     'xem trước → Nạp.')
        phieu += [''] + report
        csv_path, bak = ghi(out_dir, bang, phieu)
    except Loi as e:
        print(f'✗ {e}')
        return e.code
    if bak:
        print('• du-lieu.csv cũ (khác bản mới) → du-lieu.csv.bak')
    print(f'✓ Đã ghi {csv_path}: {st["ho_so"]} hồ sơ, {st["thua"]} thửa nhập, {st["bo"]} thửa bỏ (đã tồn tại), '
          f'{st["thieu"]} thửa thiếu scan ({len(bang)} dòng CSV kể cả tiêu đề).')
    print(f'✓ Phiếu kiểm tra: {os.path.join(out_dir, "phieu-kiem-tra.txt")}')
    if a.buoc4:
        print(f'• --buoc4: cột “{TIEN_DO}” – cả {st["ho_so"]} TB ghi “{TIEN_DO_B4}” (hồ sơ đã có trên VBDLIS – tiện ích không tiếp nhận lại)')
    if 'r' not in cols:
        print('• Excel không có cột “Check trùng tên file” (cột R) – không bỏ thửa nào.')
    if bo_dong:
        print(f'• bỏ qua {len(bo_dong)} dòng không có Số TB / Họ tên / CCCD / Số tờ / Số thửa: {ds(bo_dong)}')
    if bo_ho:
        print(f'• không lập hồ sơ {len(bo_ho)} chủ có mọi thửa đã tồn tại: TB {", ".join(bo_ho)}')
    if can_tb:
        print(f'⚠ {len(can_tb)} hồ sơ có ghi Cần xem: TB {", ".join(can_tb)}')
    print('Nạp: bảng điền → ô “Xã/Phường” = “Xã Bắc Lũng” → Dữ liệu → “Mở file CSV…” → du-lieu.csv → xem trước → Nạp.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
