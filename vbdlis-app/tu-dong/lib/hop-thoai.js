'use strict';
// Hộp chọn file / thư mục của Windows (bảng điều khiển là trang web nên không tự lấy được đường dẫn đầy đủ).
// Chạy PowerShell + Windows Forms; hộp hiện trên cùng các cửa sổ.
const { spawn } = require('node:child_process');

function chayPs(script) {
  return new Promise((resolve) => {
    const enc = Buffer.from('[Console]::OutputEncoding = [Text.Encoding]::UTF8\n' + script, 'utf16le').toString('base64');
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc], { windowsHide: true });
    let out = '';
    ps.stdout.on('data', (d) => { out += d.toString('utf8'); });
    ps.on('close', () => resolve(out.replace(/^﻿/, '').trim()));
    ps.on('error', () => resolve(''));
  });
}

const chuoiPs = (s) => "'" + String(s || '').replace(/'/g, "''") + "'";

const CHU_SO_HUU = `
Add-Type -AssemblyName System.Windows.Forms
$f = New-Object System.Windows.Forms.Form
$f.TopMost = $true; $f.ShowInTaskbar = $false; $f.StartPosition = 'CenterScreen'; $f.Size = New-Object System.Drawing.Size(1,1); $f.Opacity = 0
$f.Show(); $f.Activate()
`;

async function chonFile({ tieuDe = 'Chọn file dữ liệu', loc = 'Dữ liệu (*.xlsx;*.csv)|*.xlsx;*.csv|Tất cả (*.*)|*.*', thuMucDau = '' } = {}) {
  return chayPs(CHU_SO_HUU + `
$d = New-Object System.Windows.Forms.OpenFileDialog
$d.Title = ${chuoiPs(tieuDe)}; $d.Filter = ${chuoiPs(loc)}
if (${chuoiPs(thuMucDau)} -ne '') { $d.InitialDirectory = ${chuoiPs(thuMucDau)} }
if ($d.ShowDialog($f) -eq 'OK') { $d.FileName }
$f.Close()`);
}

// [app] 04.12-20 (bạn: “sửa phần chọn thư mục đợt nó to, nó rõ, và nó dễ dàng”): FolderBrowserDialog của Windows PowerShell là hộp cây
// thư mục kiểu cũ (nhỏ, không có thanh địa chỉ, chữ mờ khi màn hình phóng to). Dùng hộp chọn thư mục kiểu mới của Windows (IFileOpenDialog +
// FOS_PICKFOLDERS: như hộp Mở file của Explorer – to, có thanh địa chỉ, Truy cập nhanh, gõ / dán được đường dẫn), nét theo DPI màn hình,
// mở sẵn ở thư mục chứa các đợt. Hộp mới không mở được (máy thiếu bộ dịch C#…) → hộp cũ như trước.
const HOP_MOI = `
$ma = @'
using System;
using System.Runtime.InteropServices;
public static class VbdlisChonThuMuc {
  [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")] class FileOpenDialogRCW {}
  [ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IFileDialog {
    [PreserveSig] int Show(IntPtr parent);
    void SetFileTypes(uint cFileTypes, IntPtr rgFilterSpec);
    void SetFileTypeIndex(uint iFileType);
    void GetFileTypeIndex(out uint piFileType);
    void Advise(IntPtr pfde, out uint pdwCookie);
    void Unadvise(uint dwCookie);
    void SetOptions(uint fos);
    void GetOptions(out uint pfos);
    void SetDefaultFolder(IShellItem psi);
    void SetFolder(IShellItem psi);
    void GetFolder(out IShellItem ppsi);
    void GetCurrentSelection(out IShellItem ppsi);
    void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
    void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
    void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
    void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
    void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
    void GetResult(out IShellItem ppsi);
    void AddPlace(IShellItem psi, int fdap);
    void SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string pszDefaultExtension);
    void Close(int hr);
    void SetClientGuid(ref Guid guid);
    void ClearClientData();
    void SetFilter(IntPtr pFilter);
  }
  [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IShellItem {
    void BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
    void GetParent(out IShellItem ppsi);
    void GetDisplayName(uint sigdnName, out IntPtr ppszName);
    void GetAttributes(uint sfgaoMask, out uint psfgaoAttribs);
    void Compare(IShellItem psi, uint hint, out int piOrder);
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHCreateItemFromParsingName(string pszPath, IntPtr pbc, [MarshalAs(UnmanagedType.LPStruct)] Guid riid, out IShellItem ppv);
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  public static void Dpi() { try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch {} }
  static IShellItem Muc(string p) {
    if (string.IsNullOrEmpty(p)) return null;
    try { IShellItem it; SHCreateItemFromParsingName(p, IntPtr.Zero, typeof(IShellItem).GUID, out it); return it; } catch { return null; }
  }
  public static string Chon(IntPtr owner, string title, string ok, string nhan, string start, string[] noi) {
    IFileDialog d = (IFileDialog)new FileOpenDialogRCW();
    uint o; d.GetOptions(out o);
    d.SetOptions(o | 0x20 | 0x40 | 0x800);
    d.SetTitle(title);
    if (!string.IsNullOrEmpty(ok)) d.SetOkButtonLabel(ok);
    if (!string.IsNullOrEmpty(nhan)) d.SetFileNameLabel(nhan);
    foreach (string p in noi) { IShellItem n = Muc(p); if (n != null) d.AddPlace(n, 1); }
    IShellItem s = Muc(start); if (s != null) d.SetFolder(s);
    int hr = d.Show(owner);
    if (hr == unchecked((int)0x800704C7)) return null;
    if (hr != 0) Marshal.ThrowExceptionForHR(hr);
    IShellItem r; d.GetResult(out r);
    IntPtr pp; r.GetDisplayName(0x80058000, out pp);
    string kq = Marshal.PtrToStringUni(pp); Marshal.FreeCoTaskMem(pp);
    return kq;
  }
}
'@
$moi = $true
try { Add-Type -TypeDefinition $ma -Language CSharp -ErrorAction Stop; [VbdlisChonThuMuc]::Dpi() } catch { $moi = $false }
`;

async function chonThuMuc({ tieuDe = 'Chọn thư mục', thuMucDau = '', nutChon = '', nhan = '', noiNhanh = [] } = {}) {
  const cu = `
$d = New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description = ${chuoiPs(tieuDe)}; $d.ShowNewFolderButton = $false
if (${chuoiPs(thuMucDau)} -ne '') { $d.SelectedPath = ${chuoiPs(thuMucDau)} }
if ($d.ShowDialog($f) -eq 'OK') { $d.SelectedPath }`;
  const noi = '@(' + (noiNhanh.length ? noiNhanh.map(chuoiPs).join(',') : '') + ')';
  return chayPs(HOP_MOI + CHU_SO_HUU + `
$xong = $false
if ($moi) {
  try {
    $r = [VbdlisChonThuMuc]::Chon($f.Handle, ${chuoiPs(tieuDe)}, ${chuoiPs(nutChon)}, ${chuoiPs(nhan)}, ${chuoiPs(thuMucDau)}, [string[]]${noi})
    if ($r) { $r }
    $xong = $true
  } catch { $xong = $false }
}
if (-not $xong) {${cu}
}
$f.Close()`);
}

module.exports = { chonFile, chonThuMuc, chayPs };
