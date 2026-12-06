// VBDLIS Tự Động – file .exe của app.
// [app] 06.12-12 (bạn: “app hẳn như các app khác có được không”): exe là CỬA SỔ RIÊNG của app (tên + biểu tượng riêng trên thanh tác vụ, ghim được,
// lối tắt ở Start / màn hình nền), hiện bảng điều khiển bằng WebView2 – lõi Edge có sẵn trong Windows 11. Tệp WebView2: tu-dong\webview2 (gói
// Microsoft.Web.WebView2 1.0.4370.26 của Microsoft, nuget.org). Biểu tượng ở khay đồng hồ: đóng cửa sổ lúc app đang chạy → app chạy ngầm ở khay
// (bấm biểu tượng là mở lại, chuột phải → Thoát app); không chạy gì → đóng hẳn (app tự thoát sau 5 phút như cũ). Mở exe lần hai → đưa cửa sổ đang
// mở lên. App (Node.js: tu-dong\main.js --khong-mo-bang) chạy ẩn như cũ; app cần hiện bảng (đếm ngược tắt máy…) thì gọi exe --hien. Máy không dùng
// được WebView2 → như cũ: app mở bảng điều khiển bằng Chrome. Nhật ký cửa sổ: VBDLIS-App\tu-dong\cua-so-app.log.
// Biên dịch: tu-dong\tao-exe.ps1 (csc.exe có sẵn trong Windows, C# 5).
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("VBDLIS Tự Động")]
[assembly: AssemblyDescription("VBDLIS Tự Động")]
[assembly: AssemblyProduct("VBDLIS Tự Động")]
[assembly: AssemblyVersion("0.2.0.0")]
[assembly: AssemblyFileVersion("0.2.0.0")]

static class KhoiDong
{
    public const string Ten = "VBDLIS Tự Động";
    public static string AppDir, TuDong, MainJs, Wv, GocDuLieu, BanWv = "";
    public static EventWaitHandle HienLai;

    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

    [STAThread]
    static int Main(string[] args)
    {
        bool hien = Array.IndexOf(args, "--hien") >= 0;
        try { if (!SetProcessDpiAwarenessContext(new IntPtr(-4))) SetProcessDPIAware(); } catch { try { SetProcessDPIAware(); } catch { } }
        try
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            AppDir = Path.GetDirectoryName(Application.ExecutablePath);
            TuDong = Path.Combine(AppDir, "tu-dong");
            MainJs = Path.Combine(TuDong, "main.js");
            Wv = Path.Combine(TuDong, "webview2");
            string goc = Environment.GetEnvironmentVariable("VBDLIS_APP_GOC"); // như app: biến môi trường chỉ dùng khi thử
            GocDuLieu = string.IsNullOrEmpty(goc) ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "VBDLIS-App") : goc;
            if (!File.Exists(MainJs))
            {
                MessageBox.Show("Không thấy " + MainJs + "\n\nFile .exe phải nằm trong thư mục vbdlis-app (cạnh thư mục tu-dong).", Ten, MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            string node = TimNode();
            if (node == null)
            {
                MessageBox.Show("Máy chưa có Node.js (cần để chạy app).\n\nCài Node.js bản LTS từ https://nodejs.org rồi mở lại app.", Ten, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return 1;
            }
            // một cửa sổ app: đã có thì đưa nó lên rồi thôi
            string duoi = MaNgan(GocDuLieu.ToLowerInvariant());
            bool moi;
            Mutex khoa = new Mutex(true, "Local\\VBDLIS-Tu-Dong-Cua-So-" + duoi, out moi);
            if (!moi)
            {
                try { EventWaitHandle.OpenExisting("Local\\VBDLIS-Tu-Dong-Hien-" + duoi).Set(); } catch { }
                return 0;
            }
            HienLai = new EventWaitHandle(false, EventResetMode.AutoReset, "Local\\VBDLIS-Tu-Dong-Hien-" + duoi);
            AppDomain.CurrentDomain.AssemblyResolve += TimDll;
            string loi = File.Exists(Path.Combine(Wv, "Microsoft.Web.WebView2.Core.dll")) && File.Exists(Path.Combine(Wv, "Microsoft.Web.WebView2.WinForms.dll"))
                ? null : "thiếu thư mục tu-dong\\webview2";
            if (loi == null)
                try { loi = KiemWebView2(); } catch (Exception e) { loi = e.GetType().Name + ": " + e.Message; }
            if (loi != null)
            {
                // như cũ: app mở bảng điều khiển bằng Chrome
                Ghi("Không dùng được WebView2 (" + loi + ") – bảng điều khiển mở bằng Chrome như cũ");
                if (hien) GuiLenhCho("{\"lenh\":\"moBang\",\"chrome\":true}", 5);
                else ChayNode(node, false);
                return 0;
            }
            Ghi("Mở cửa sổ app (WebView2 " + BanWv + ")" + (hien ? " – app gọi" : ""));
            if (!hien) ChayNode(node, true);
            ChayCuaSo();
            GC.KeepAlive(khoa);
            return 0;
        }
        catch (Exception e)
        {
            Ghi("Lỗi: " + e);
            MessageBox.Show("Không mở được app:\n" + e.Message, Ten, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    // tệp WebView2 nằm ở tu-dong\webview2 (không để cạnh exe)
    static Assembly TimDll(object s, ResolveEventArgs e)
    {
        string ten = new AssemblyName(e.Name).Name;
        if (!ten.StartsWith("Microsoft.Web.WebView2", StringComparison.OrdinalIgnoreCase)) return null;
        string f = Path.Combine(Wv, ten + ".dll");
        return File.Exists(f) ? Assembly.LoadFrom(f) : null;
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static string KiemWebView2()
    {
        if (!File.Exists(Path.Combine(Wv, "Microsoft.Web.WebView2.WinForms.dll"))) return "thiếu tu-dong\\webview2";
        string kien = (Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? "").ToUpperInvariant();
        string thu = kien == "ARM64" ? "win-arm64" : IntPtr.Size == 8 ? "win-x64" : "win-x86";
        CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Wv, thu));
        string ban;
        try { ban = CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch (WebView2RuntimeNotFoundException) { return "máy chưa có WebView2 Runtime"; }
        if (string.IsNullOrEmpty(ban)) return "máy chưa có WebView2 Runtime";
        BanWv = ban;
        return null;
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static void ChayCuaSo() { Application.Run(new CuaSo()); }

    static void ChayNode(string node, bool khongMoBang)
    {
        var psi = new ProcessStartInfo(node, "\"" + MainJs + "\"" + (khongMoBang ? " --khong-mo-bang" : ""))
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            WorkingDirectory = TuDong
        };
        Process.Start(psi);
    }

    // cổng + mã của app đang chạy (app ghi khi mở, xoá khi thoát)
    public static string[] DocMayChu()
    {
        try
        {
            string f = Path.Combine(GocDuLieu, "tu-dong", "may-chu.json");
            if (!File.Exists(f)) return null;
            string s;
            using (var fs = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            using (var r = new StreamReader(fs, Encoding.UTF8)) s = r.ReadToEnd();
            Match c = Regex.Match(s, "\"cong\"\\s*:\\s*(\\d+)");
            Match m = Regex.Match(s, "\"ma\"\\s*:\\s*\"([^\"]+)\"");
            if (!c.Success || !m.Success) return null;
            return new[] { c.Groups[1].Value, m.Groups[1].Value };
        }
        catch { return null; }
    }

    // app đang chạy có trả lời ở cổng này không
    public static bool Song(string cong)
    {
        try
        {
            var q = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + cong + "/");
            q.Proxy = null;
            q.Timeout = 2000;
            using (var r = (HttpWebResponse)q.GetResponse()) return r.StatusCode == HttpStatusCode.OK;
        }
        catch { return false; }
    }

    // gửi một lệnh cho app (như bảng điều khiển gửi); null = không gửi được
    public static string GuiLenh(string json)
    {
        string[] m = DocMayChu();
        if (m == null) return null;
        try
        {
            var q = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + m[0] + "/api/lenh");
            q.Proxy = null;
            q.Method = "POST";
            q.Timeout = 4000;
            q.ContentType = "application/json";
            q.Headers["x-ma"] = m[1];
            byte[] b = Encoding.UTF8.GetBytes(json);
            using (var w = q.GetRequestStream()) w.Write(b, 0, b.Length);
            using (var r = (HttpWebResponse)q.GetResponse())
            using (var sr = new StreamReader(r.GetResponseStream(), Encoding.UTF8)) return sr.ReadToEnd();
        }
        catch { return null; }
    }

    static void GuiLenhCho(string json, int lan)
    {
        for (int i = 0; i < lan; i++)
        {
            if (GuiLenh(json) != null) return;
            Thread.Sleep(2000);
        }
    }

    public static void Ghi(string s)
    {
        try
        {
            string d = Path.Combine(GocDuLieu, "tu-dong");
            Directory.CreateDirectory(d);
            string f = Path.Combine(d, "cua-so-app.log");
            if (File.Exists(f) && new FileInfo(f).Length > 200000) File.Delete(f);
            File.AppendAllText(f, "[" + DateTime.Now.ToString("dd/MM HH:mm:ss") + "] " + s + Environment.NewLine, Encoding.UTF8);
        }
        catch { }
    }

    static string MaNgan(string s)
    {
        uint h = 2166136261;
        foreach (char ch in s) { h ^= ch; h *= 16777619; }
        return h.ToString("x8");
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

class CuaSo : Form
{
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);

    readonly WebView2 wv;
    readonly NotifyIcon khay;
    readonly System.Windows.Forms.Timer nhip;
    readonly DateTime batDau = DateTime.Now;
    string urlDang = "";       // địa chỉ bảng điều khiển đang mở
    bool sanSang, dangKiem, dangChay, thoatHan, daBaoKhay, daBaoCham;

    public CuaSo()
    {
        Text = KhoiDong.Ten;
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
        BackColor = Color.White;
        StartPosition = FormStartPosition.Manual;
        DatViTri();

        wv = new WebView2();
        wv.Dock = DockStyle.Fill;
        wv.DefaultBackgroundColor = Color.White;
        wv.CreationProperties = new CoreWebView2CreationProperties { UserDataFolder = Path.Combine(KhoiDong.GocDuLieu, "cua-so-app") };
        Controls.Add(wv);

        khay = new NotifyIcon();
        try { khay.Icon = new Icon(Icon, SystemInformation.SmallIconSize); } catch { khay.Icon = Icon; }
        khay.Text = KhoiDong.Ten;
        var menu = new ContextMenuStrip();
        var mo = (ToolStripMenuItem)menu.Items.Add("Mở " + KhoiDong.Ten, null, delegate { Hien(); });
        mo.Font = new Font(menu.Font, FontStyle.Bold);
        menu.Items.Add("Thoát app", null, delegate { ThoatApp(); });
        khay.ContextMenuStrip = menu;
        khay.MouseClick += delegate (object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) Hien(); };
        khay.BalloonTipClicked += delegate { Hien(); };
        khay.Visible = true;

        nhip = new System.Windows.Forms.Timer();
        nhip.Interval = 1500;
        nhip.Tick += delegate { Kiem(); };
        Load += async delegate { await KhoiTao(); };
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        // exe mở lần hai / app gọi --hien → đưa cửa sổ lên
        var t = new Thread(delegate ()
        {
            while (true)
            {
                KhoiDong.HienLai.WaitOne();
                try { BeginInvoke((Action)Hien); } catch { return; }
            }
        });
        t.IsBackground = true;
        t.Start();
    }

    async Task KhoiTao()
    {
        try
        {
            await wv.EnsureCoreWebView2Async(null);
        }
        catch (Exception e)
        {
            KhoiDong.Ghi("WebView2 không khởi tạo được: " + e.Message + " – mở bảng bằng Chrome như cũ");
            thoatHan = true;
            Hide();
            khay.Visible = false;
            ThreadPool.QueueUserWorkItem(delegate
            {
                for (int i = 0; i < 30 && KhoiDong.GuiLenh("{\"lenh\":\"moBang\",\"chrome\":true}") == null; i++) Thread.Sleep(2000);
                try { BeginInvoke((Action)Close); } catch { }
            });
            return;
        }
        CoreWebView2 c = wv.CoreWebView2;
        c.Settings.IsStatusBarEnabled = false;
        c.DocumentTitleChanged += delegate
        {
            string t = c.DocumentTitle;
            if (!string.IsNullOrEmpty(t) && !t.StartsWith("http") && !t.StartsWith("data:") && t != "about:blank") Text = t;
        };
        c.WebMessageReceived += delegate (object s, CoreWebView2WebMessageReceivedEventArgs e) { NhanTin(e); };
        c.NewWindowRequested += delegate (object s, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; MoNgoai(e.Uri); };
        c.NavigationStarting += delegate (object s, CoreWebView2NavigationStartingEventArgs e)
        {
            string u = e.Uri ?? "";
            if (u.StartsWith("http://127.0.0.1:") || u.StartsWith("data:") || u.StartsWith("about:")) return;
            e.Cancel = true; // trang khác: mở bằng trình duyệt, không đổi bảng điều khiển
            MoNgoai(u);
        };
        c.ProcessFailed += delegate (object s, CoreWebView2ProcessFailedEventArgs e)
        {
            KhoiDong.Ghi("WebView2 hỏng tiến trình (" + e.ProcessFailedKind + ") – tải lại");
            try { if (urlDang != "") c.Navigate(urlDang); } catch { }
        };
        TrangCho("Đang mở app…", "");
        sanSang = true;
        Kiem();
        nhip.Start();
    }

    // trang chờ (chưa nối được app)
    void TrangCho(string tieuDe, string loi)
    {
        urlDang = "";
        string h = "<!doctype html><html><head><meta charset=\"utf-8\"><style>html,body{height:100%;margin:0;background:#fff;color:#1d1d1f;"
            + "font:15px 'Segoe UI Variable','Segoe UI',system-ui,sans-serif}body{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px}"
            + "h1{font-size:20px;font-weight:600;margin:0}p{margin:0;color:#6e6e73;max-width:560px;text-align:center}</style></head><body><h1>"
            + WebUtility.HtmlEncode(tieuDe) + "</h1><p>" + WebUtility.HtmlEncode(loi) + "</p></body></html>";
        try { wv.CoreWebView2.NavigateToString(h); } catch { }
    }

    // mỗi 1,5 giây: app đang ở cổng / mã nào (khởi động lại vì cổng cũ bận thì đổi) → mở bảng điều khiển ở đó
    void Kiem()
    {
        if (!sanSang || dangKiem || thoatHan) return;
        string[] m = KhoiDong.DocMayChu();
        if (m == null)
        {
            if (urlDang == "" && !daBaoCham && (DateTime.Now - batDau).TotalSeconds > 90)
            {
                daBaoCham = true;
                TrangCho("Chưa mở được app", "Đợi thêm chút hoặc mở lại “VBDLIS Tự Động.exe”. Nhật ký: thư mục VBDLIS-App\\tu-dong\\nhat-ky.");
            }
            return;
        }
        string url = "http://127.0.0.1:" + m[0] + "/#" + m[1];
        if (url == urlDang) return;
        dangKiem = true;
        string cong = m[0];
        ThreadPool.QueueUserWorkItem(delegate
        {
            bool song = KhoiDong.Song(cong);
            try
            {
                BeginInvoke((Action)delegate
                {
                    dangKiem = false;
                    if (!song || url == urlDang || thoatHan) return;
                    urlDang = url;
                    wv.CoreWebView2.Navigate(url);
                    KhoiDong.Ghi("Mở bảng điều khiển (cổng " + cong + ")");
                });
            }
            catch { }
        });
    }

    // bảng điều khiển báo: app đang chạy hay không, app đã thoát
    void NhanTin(CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!(e.Source ?? "").StartsWith("http://127.0.0.1:")) return;
        string s;
        try { s = e.TryGetWebMessageAsString(); } catch { return; }
        if (s == "chay:1") dangChay = true;
        else if (s == "chay:0") dangChay = false;
        else if (s == "thoat")
        {
            KhoiDong.Ghi("App đã thoát – đóng cửa sổ");
            thoatHan = true;
            Close();
        }
    }

    void Hien()
    {
        if (thoatHan) return;
        if (!Visible) Show();
        if (WindowState == FormWindowState.Minimized) ShowWindow(Handle, 9); // SW_RESTORE: về như trước khi thu nhỏ (kể cả phóng to)
        Activate();
        SetForegroundWindow(Handle);
        TopMost = true;
        TopMost = false;
        Kiem();
    }

    void ThoatApp()
    {
        Hien();
        if (MessageBox.Show(this, "Các luồng đang chạy sẽ dừng ngay. Cửa sổ Chrome của các luồng vẫn mở, giữ đăng nhập.", "Thoát app?",
                MessageBoxButtons.OKCancel, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.OK) return;
        KhoiDong.Ghi("Bạn bấm Thoát app ở khay");
        KhoiDong.GuiLenh("{\"lenh\":\"thoat\"}");
        thoatHan = true;
        Close();
    }

    static void MoNgoai(string u)
    {
        if (u != null && (u.StartsWith("http://") || u.StartsWith("https://")))
        {
            try { Process.Start(u); } catch { }
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        if (!thoatHan && e.CloseReason == CloseReason.UserClosing && dangChay)
        {
            // đang chạy: xuống khay đồng hồ, app chạy tiếp
            e.Cancel = true;
            Hide();
            KhoiDong.Ghi("Đóng cửa sổ lúc app đang chạy – app chạy tiếp ở khay đồng hồ");
            if (!daBaoKhay)
            {
                daBaoKhay = true;
                khay.ShowBalloonTip(6000, KhoiDong.Ten, "App vẫn đang chạy ở đây. Bấm biểu tượng này để mở lại; chuột phải → Thoát app để tắt hẳn.", ToolTipIcon.Info);
            }
            return;
        }
        LuuViTri();
        nhip.Stop();
        khay.Visible = false;
        base.OnFormClosing(e);
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        khay.Dispose();
        base.OnFormClosed(e);
    }

    // ---- vị trí cửa sổ: nhớ lần trước (VBDLIS-App\tu-dong\cua-so-app.txt) ----
    static string TepViTri() { return Path.Combine(KhoiDong.GocDuLieu, "tu-dong", "cua-so-app.txt"); }

    void DatViTri()
    {
        Rectangle wa = Screen.PrimaryScreen.WorkingArea;
        float tiLe = 1f;
        try { using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) tiLe = g.DpiX / 96f; } catch { }
        int w = Math.Min(wa.Width, (int)(1500 * tiLe)), h = Math.Min(wa.Height, (int)(960 * tiLe));
        Bounds = new Rectangle(wa.Left + (wa.Width - w) / 2, wa.Top + (wa.Height - h) / 2, w, h);
        bool phongTo = w >= wa.Width || h >= wa.Height;
        try
        {
            string[] p = File.ReadAllText(TepViTri()).Trim().Split(' ');
            var r = new Rectangle(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]), int.Parse(p[3]));
            bool thay = false;
            foreach (Screen sc in Screen.AllScreens)
            {
                Rectangle x = Rectangle.Intersect(sc.WorkingArea, r);
                if (x.Width > 200 && x.Height > 150) thay = true;
            }
            if (thay && r.Width >= 600 && r.Height >= 400) { Bounds = r; phongTo = p.Length > 4 && p[4] == "1"; }
        }
        catch { }
        if (phongTo) WindowState = FormWindowState.Maximized;
    }

    void LuuViTri()
    {
        try
        {
            Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            File.WriteAllText(TepViTri(), r.X + " " + r.Y + " " + r.Width + " " + r.Height + " " + (WindowState == FormWindowState.Maximized ? "1" : "0"));
        }
        catch { }
    }
}
