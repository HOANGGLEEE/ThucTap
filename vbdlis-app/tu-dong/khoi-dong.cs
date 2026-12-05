// VBDLIS Tự Động – file .exe khởi động: chạy app (Node.js: tu-dong\main.js) ẩn, không loé cửa sổ đen.
// App đang chạy rồi thì main.js chỉ mở lại cửa sổ bảng điều khiển. Biên dịch: tu-dong\tao-exe.ps1 (csc.exe có sẵn trong Windows).
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("VBDLIS Tự Động")]
[assembly: AssemblyDescription("VBDLIS Tự Động")]
[assembly: AssemblyProduct("VBDLIS Tự Động")]
[assembly: AssemblyVersion("0.1.0.0")]
[assembly: AssemblyFileVersion("0.1.0.0")]

static class KhoiDong
{
    const string Ten = "VBDLIS Tự Động";

    [STAThread]
    static int Main()
    {
        try
        {
            Application.EnableVisualStyles();
            string appDir = Path.GetDirectoryName(Application.ExecutablePath);
            string main = Path.Combine(appDir, "tu-dong", "main.js");
            if (!File.Exists(main))
            {
                MessageBox.Show("Không thấy " + main + "\n\nFile .exe phải nằm trong thư mục vbdlis-app (cạnh thư mục tu-dong).", Ten, MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            string node = TimNode();
            if (node == null)
            {
                MessageBox.Show("Máy chưa có Node.js (cần để chạy app).\n\nCài Node.js bản LTS từ https://nodejs.org rồi mở lại app.", Ten, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return 1;
            }
            var psi = new ProcessStartInfo(node, "\"" + main + "\"")
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = Path.GetDirectoryName(main)
            };
            Process.Start(psi);
            return 0;
        }
        catch (Exception e)
        {
            MessageBox.Show("Không mở được app:\n" + e.Message, Ten, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static string TimNode()
    {
        foreach (string goc in new[] { Environment.GetEnvironmentVariable("ProgramFiles"), Environment.GetEnvironmentVariable("ProgramFiles(x86)"), Environment.GetEnvironmentVariable("LOCALAPPDATA") + @"\Programs" })
        {
            if (string.IsNullOrEmpty(goc)) continue;
            string f = Path.Combine(goc, @"nodejs\node.exe");
            if (File.Exists(f)) return f;
        }
        foreach (string d in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';'))
        {
            try
            {
                string f = Path.Combine(d.Trim().Trim('"'), "node.exe");
                if (d.Trim().Length > 0 && File.Exists(f)) return f;
            }
            catch { }
        }
        return null;
    }
}
