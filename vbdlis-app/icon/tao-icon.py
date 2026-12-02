# -*- coding: utf-8 -*-
# Vẽ lại icon từ icon.svg (cỡ lớn) và icon-nho.svg (16–24, ít chi tiết cho rõ): python tao-icon.py
# → vbdlis.ico (16…256), giao-dien/icon.ico, giao-dien/icon-256.png
import io, os, struct, subprocess, sys, tempfile
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
CH = next((p for p in (os.path.join(os.environ.get(v, ''), 'Google', 'Chrome', 'Application', 'chrome.exe') for v in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA')) if os.path.exists(p)), None)
if not CH: sys.exit('không thấy Chrome')
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    def ve(ten):
        f = os.path.join(t, ten + '.png')
        subprocess.run([CH, '--headless=new', '--user-data-dir=' + os.path.join(t, 'hs'), '--hide-scrollbars', '--default-background-color=00000000', '--force-device-scale-factor=4', '--window-size=256,256', '--screenshot=' + f, 'file:///' + os.path.join(D, ten + '.svg').replace(os.sep, '/')], check=True, capture_output=True, timeout=60)
        return Image.open(f).convert('RGBA').crop((0, 0, 1024, 1024)).copy()
    lon, nho = ve('icon'), ve('icon-nho')
co = [16, 20, 24, 32, 40, 48, 64, 128, 256]
anh = []
for c in co:
    b = io.BytesIO()
    (nho if c <= 24 else lon).resize((c, c), Image.LANCZOS).save(b, 'PNG', optimize=True)
    anh.append(b.getvalue())
# .ico ghi tay: mỗi cỡ giữ đúng hình của nó (Pillow tự thu nhỏ từ một ảnh)
dau = struct.pack('<HHH', 0, 1, len(co))
vt = 6 + 16 * len(co)
bang = b''
for c, a in zip(co, anh):
    bang += struct.pack('<BBBBHHII', c % 256, c % 256, 0, 0, 1, 32, len(a), vt)
    vt += len(a)
ico = dau + bang + b''.join(anh)
gd = os.path.join(D, '..', 'tu-dong', 'giao-dien')
for f in (os.path.join(D, 'vbdlis.ico'), os.path.join(gd, 'icon.ico')): open(f, 'wb').write(ico)
open(os.path.join(gd, 'icon-256.png'), 'wb').write(anh[-1])
print('OK', len(ico), 'byte')
