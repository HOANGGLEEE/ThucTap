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

async function chonThuMuc({ tieuDe = 'Chọn thư mục', thuMucDau = '' } = {}) {
  return chayPs(CHU_SO_HUU + `
$d = New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description = ${chuoiPs(tieuDe)}; $d.ShowNewFolderButton = $false
if (${chuoiPs(thuMucDau)} -ne '') { $d.SelectedPath = ${chuoiPs(thuMucDau)} }
if ($d.ShowDialog($f) -eq 'OK') { $d.SelectedPath }
$f.Close()`);
}

module.exports = { chonFile, chonThuMuc, chayPs };
