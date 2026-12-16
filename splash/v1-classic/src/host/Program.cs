using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace AntigravitySplash
{
    internal static class NativeMethods
    {
        public static readonly IntPtr DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = new IntPtr(-4);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiFlag);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetProcessDPIAware();

        [DllImport("dwmapi.dll")]
        public static extern int DwmFlush();

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        public static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool AllowSetForegroundWindow(int dwProcessId);

        public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
        public const uint SWP_NOSIZE = 0x0001;
        public const uint SWP_NOMOVE = 0x0002;
        public const uint SWP_NOACTIVATE = 0x0010;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
        public struct DEVMODE
        {
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string dmDeviceName;
            public short dmSpecVersion;
            public short dmDriverVersion;
            public short dmSize;
            public short dmDriverExtra;
            public int dmFields;
            public int dmPositionX;
            public int dmPositionY;
            public int dmDisplayOrientation;
            public int dmDisplayFixedOutput;
            public short dmColor;
            public short dmDuplex;
            public short dmYResolution;
            public short dmTTOption;
            public short dmCollate;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string dmFormName;
            public short dmLogPixels;
            public int dmBitsPerPel;
            public int dmPelsWidth;
            public int dmPelsHeight;
            public int dmDisplayFlags;
            public int dmDisplayFrequency;
        }

        [DllImport("user32.dll", CharSet = CharSet.Ansi)]
        public static extern bool EnumDisplaySettings(string lpszDeviceName, int iModeNum, ref DEVMODE lpDevMode);

        public static void GetDisplayMode(Screen targetScreen, out int width, out int height, out int refreshHz)
        {
            DEVMODE dm = new DEVMODE();
            dm.dmSize = (short)Marshal.SizeOf(typeof(DEVMODE));
            string devName = targetScreen != null ? targetScreen.DeviceName : null;
            if (EnumDisplaySettings(devName, -1, ref dm))
            {
                width = dm.dmPelsWidth;
                height = dm.dmPelsHeight;
                refreshHz = dm.dmDisplayFrequency > 0 ? dm.dmDisplayFrequency : 60;
            }
            else
            {
                Rectangle b = (targetScreen ?? Screen.PrimaryScreen).Bounds;
                width = b.Width;
                height = b.Height;
                refreshHz = 60;
            }
        }
    }

    internal sealed class LaunchOptions
    {
        public bool Preview = false;
        public bool Loop = false;
        public bool ShowFps = false;
        public bool Hold = false;
        public double Duration = 12.2;
        public string VerifyDir = null;
        public string ProfilePath = null;
        public string TargetExe = null;
        public string TargetArgs = "--remote-debugging-port=0";
        public bool ActivateIfRunning = true;

        public static LaunchOptions Parse(string[] args)
        {
            LaunchOptions opt = new LaunchOptions();
            string defaultAgy = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Programs", "antigravity", "Antigravity.exe");
            opt.TargetExe = defaultAgy;

            List<string> passthrough = new List<string>();
            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i];
                string low = a.ToLowerInvariant();
                if (low == "--preview" || low == "-p") opt.Preview = true;
                else if (low == "--loop" || low == "-l") { opt.Loop = true; opt.Preview = true; }
                else if (low == "--fps" || low == "-f") opt.ShowFps = true;
                else if (low == "--hold") { opt.Hold = true; opt.Preview = true; }
                else if (low == "--bench") { opt.Preview = true; opt.ShowFps = true; }
                else if (low == "--force-launch") opt.ActivateIfRunning = false;
                else if (low.StartsWith("--duration="))
                {
                    double d;
                    if (double.TryParse(a.Substring("--duration=".Length), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out d) && d >= 4.0)
                        opt.Duration = d;
                }
                else if (low.StartsWith("--verify="))
                {
                    opt.VerifyDir = a.Substring("--verify=".Length).Trim('"');
                    opt.Preview = true;
                }
                else if (low.StartsWith("--profile="))
                {
                    opt.ProfilePath = a.Substring("--profile=".Length).Trim('"');
                    opt.Preview = true;
                }
                else if (low.StartsWith("--target="))
                {
                    opt.TargetExe = a.Substring("--target=".Length).Trim('"');
                }
                else
                {
                    passthrough.Add(a);
                }
            }

            if (passthrough.Count > 0)
            {
                bool hasCdpFlag = false;
                List<string> quoted = new List<string>(passthrough.Count + 1);
                for (int i = 0; i < passthrough.Count; i++)
                {
                    string arg = passthrough[i];
                    if (arg.StartsWith("--remote-debugging-port", StringComparison.OrdinalIgnoreCase))
                        hasCdpFlag = true;
                    quoted.Add(QuoteArg(arg));
                }
                if (!hasCdpFlag)
                {
                    quoted.Insert(0, "--remote-debugging-port=0");
                }
                opt.TargetArgs = string.Join(" ", quoted.ToArray());
            }
            return opt;
        }

        private static string QuoteArg(string arg)
        {
            if (string.IsNullOrEmpty(arg)) return "\"\"";
            bool needsQuotes = false;
            for (int i = 0; i < arg.Length; i++)
            {
                char c = arg[i];
                if (c == ' ' || c == '\t' || c == '"') { needsQuotes = true; break; }
            }
            if (!needsQuotes) return arg;
            StringBuilder sb = new StringBuilder();
            sb.Append('"');
            int backslashes = 0;
            for (int i = 0; i < arg.Length; i++)
            {
                char c = arg[i];
                if (c == '\\') backslashes++;
                else if (c == '"') { sb.Append('\\', backslashes * 2 + 1); sb.Append('"'); backslashes = 0; }
                else { if (backslashes > 0) { sb.Append('\\', backslashes); backslashes = 0; } sb.Append(c); }
            }
            if (backslashes > 0) sb.Append('\\', backslashes * 2);
            sb.Append('"');
            return sb.ToString();
        }
    }

    internal sealed class SplashForm : Form
    {
        private readonly LaunchOptions _opt;
        private readonly string _baseDir;
        private readonly string _webDir;
        private readonly string _targetProcName;
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private WebView2 _webView;
        private System.Windows.Forms.Timer _watchdogTimer;
        private readonly Stopwatch _sessionSw = Stopwatch.StartNew();
        private volatile bool _closingStarted = false;
        private volatile bool _playbackStarted = false;
        private double _closingStartedAtSec = -1.0;
        private bool _targetLaunched = false;
        private readonly object _launchLock = new object();
        private int _cachedTargetPid = 0;
        private Dictionary<string, object> _cachedNodes = null;
        private readonly object _nodesLock = new object();
        private int _dispW;
        private int _dispH;
        private int _dispHz;
        private TaskCompletionSource<bool> _texturesReadyTcs = new TaskCompletionSource<bool>();
        private string _gpuName = "Detecting...";
        private int _physW = 2560;
        private int _physH = 1440;
        private int _texLoadMs = 0;
        private string _navStatus = "pending";
        private readonly List<string> _jsErrors = new List<string>();

        public SplashForm(LaunchOptions opt)
        {
            _opt = opt;
            _baseDir = AppDomain.CurrentDomain.BaseDirectory;
            _webDir = Path.Combine(_baseDir, "web");
            string procName = !string.IsNullOrEmpty(_opt.TargetExe) ? Path.GetFileNameWithoutExtension(_opt.TargetExe) : "Antigravity";
            _targetProcName = string.IsNullOrEmpty(procName) ? "Antigravity" : procName;

            Screen targetScreen = Screen.FromPoint(Cursor.Position) ?? Screen.PrimaryScreen;
            NativeMethods.GetDisplayMode(targetScreen, out _dispW, out _dispH, out _dispHz);

            Rectangle screenBounds = targetScreen.Bounds;
            Text = "ANTIGRAVITY";
            AutoScaleMode = AutoScaleMode.None;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            Bounds = screenBounds;
            BackColor = Color.Black;
            TopMost = true;
            ShowInTaskbar = false;
            KeyPreview = true;
            DoubleBuffered = true;

            _webView = new WebView2();
            _webView.Dock = DockStyle.Fill;
            _webView.DefaultBackgroundColor = Color.Black;
            _webView.KeyDown += OnWebViewKeyDown;
            Controls.Add(_webView);

            Load += OnFormLoad;
            KeyDown += OnFormKeyDown;
            Deactivate += OnFormDeactivate;
            FormClosed += OnFormClosedCleanup;

            if (!_opt.Loop && !_opt.Hold && string.IsNullOrEmpty(_opt.VerifyDir))
            {
                _watchdogTimer = new System.Windows.Forms.Timer();
                _watchdogTimer.Interval = 500;
                _watchdogTimer.Tick += OnWatchdogTick;
                _watchdogTimer.Start();
            }
        }

        private void OnFormClosedCleanup(object sender, FormClosedEventArgs e)
        {
            if (_watchdogTimer != null)
            {
                try { _watchdogTimer.Stop(); _watchdogTimer.Dispose(); } catch { }
                _watchdogTimer = null;
            }
        }

        private void OnFormDeactivate(object sender, EventArgs e)
        {
            if (!_closingStarted && !IsDisposed && IsHandleCreated)
            {
                try
                {
                    NativeMethods.SetWindowPos(
                        Handle,
                        NativeMethods.HWND_TOPMOST,
                        0, 0, 0, 0,
                        NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE | NativeMethods.SWP_NOACTIVATE);
                }
                catch { }
            }
        }

        private void OnWatchdogTick(object sender, EventArgs e)
        {
            if (IsDisposed) return;
            double sec = _sessionSw.Elapsed.TotalSeconds;
            if (_closingStarted)
            {
                if (_closingStartedAtSec >= 0 && (sec - _closingStartedAtSec) > 3.0)
                    EmergencyFailClose("Exit fade watchdog timeout");
                return;
            }
            if (!_playbackStarted && sec > 10.0)
            {
                EmergencyFailClose("Watchdog: WebView2/WebGL failed to start playback within 10s");
            }
            else if (sec > _opt.Duration + 6.0)
            {
                BeginExitFade();
            }
        }

        private void WriteErrorLog(string message)
        {
            try
            {
                string dir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AntigravitySplash");
                Directory.CreateDirectory(dir);
                string line = string.Format("[{0}] {1}{2}", DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss.fff"), message, Environment.NewLine);
                File.AppendAllText(Path.Combine(dir, "splash_error.log"), line, Encoding.UTF8);
            }
            catch { }
        }

        private void EmergencyFailClose(string reason)
        {
            WriteErrorLog(reason);
            if (!string.IsNullOrEmpty(_opt.VerifyDir)) return;
            if (InvokeRequired)
            {
                try { if (!IsDisposed && IsHandleCreated) BeginInvoke(new Action(delegate { EmergencyFailClose(reason); })); }
                catch { }
                return;
            }
            _closingStarted = true;
            try { TopMost = false; } catch { }
            EnsureTargetLaunched();
            BringAntigravityToFrontBehindSplash();
            try { if (!IsDisposed) Close(); } catch { }
        }

        protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        {
            Keys keyCode = keyData & Keys.KeyCode;
            if (keyCode == Keys.Escape || keyCode == Keys.Space)
            {
                BeginInvoke(new Action(delegate { BeginExitFade(); }));
                return true;
            }
            return base.ProcessCmdKey(ref msg, keyData);
        }

        private void OnWebViewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape || e.KeyCode == Keys.Space)
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                BeginInvoke(new Action(delegate { BeginExitFade(); }));
            }
        }

        private void OnFormKeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape || e.KeyCode == Keys.Space)
            {
                e.Handled = true;
                e.SuppressKeyPress = true;
                BeginExitFade();
            }
            else if (e.KeyCode == Keys.F && !_webView.Focused)
            {
                e.Handled = true;
                SendToWeb(new Dictionary<string, object> { { "type", "toggle_fps" } });
            }
            else if (e.KeyCode == Keys.R && !_webView.Focused)
            {
                e.Handled = true;
                SendToWeb(new Dictionary<string, object> { { "type", "replay" } });
            }
        }

        private async void OnFormLoad(object sender, EventArgs e)
        {
            try
            {
                string userDataDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AntigravitySplash", "WebView2Cache");
                Directory.CreateDirectory(userDataDir);

                // Force NVIDIA RTX 3080 Ti high-performance GPU + D3D11 ANGLE + native 165Hz VSync!
                CoreWebView2EnvironmentOptions envOpts = new CoreWebView2EnvironmentOptions(
                    "--force_high_performance_gpu --use-gl=angle --use-angle=d3d11 " +
                    "--enable-gpu-rasterization --enable-zero-copy --ignore-gpu-blocklist " +
                    "--autoplay-policy=no-user-gesture-required");

                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, userDataDir, envOpts);
                await _webView.EnsureCoreWebView2Async(env);

                CoreWebView2 core = _webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = _opt.Preview;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;

                core.SetVirtualHostNameToFolderMapping(
                    "appassets.antigravity",
                    _webDir,
                    CoreWebView2HostResourceAccessKind.Allow);

                core.ProcessFailed += delegate(object s2, CoreWebView2ProcessFailedEventArgs pfArgs)
                {
                    string err = "WebView2 ProcessFailed: " + pfArgs.ProcessFailedKind;
                    lock (_jsErrors) { _jsErrors.Add(err); }
                    EmergencyFailClose(err);
                };

                core.NavigationCompleted += delegate(object s2, CoreWebView2NavigationCompletedEventArgs navArgs)
                {
                    _navStatus = string.Format("ok={0} err={1}", navArgs.IsSuccess, navArgs.WebErrorStatus);
                    if (!navArgs.IsSuccess)
                    {
                        string err = "Navigation failed: " + _navStatus;
                        lock (_jsErrors) { _jsErrors.Add(err); }
                        EmergencyFailClose(err);
                    }
                };

                await core.AddScriptToExecuteOnDocumentCreatedAsync(
                    "window.__bootErrors=[];" +
                    "window.addEventListener('error',function(e){window.__bootErrors.push(String(e.message)+' @ '+e.filename+':'+e.lineno);if(window.chrome&&window.chrome.webview)window.chrome.webview.postMessage({type:'js_error',message:String(e.message)+' @ '+e.filename+':'+e.lineno});});" +
                    "window.addEventListener('unhandledrejection',function(e){window.__bootErrors.push('REJ: '+String(e.reason));if(window.chrome&&window.chrome.webview)window.chrome.webview.postMessage({type:'js_error',message:'REJ: '+String(e.reason)});});"
                );

                core.WebMessageReceived += OnWebMessageReceived;

                string query = string.Format(
                    "duration={0}&preview={1}&loop={2}&fps={3}&hold={4}",
                    _opt.Duration.ToString(System.Globalization.CultureInfo.InvariantCulture),
                    _opt.Preview ? "1" : "0",
                    _opt.Loop ? "1" : "0",
                    _opt.ShowFps ? "1" : "0",
                    _opt.Hold ? "1" : "0");

                core.Navigate("https://appassets.antigravity/index.html?" + query);

                // Kick off real local telemetry + background Antigravity launch if not in preview mode
                Task bgTask = Task.Run(new Action(RunHostTelemetryAndLaunch));
                if (bgTask == null) { }

                if (!string.IsNullOrEmpty(_opt.VerifyDir))
                {
                    await RunVerificationSuiteAsync(_opt.VerifyDir);
                }
            }
            catch (Exception ex)
            {
                EmergencyFailClose(ex.ToString());
            }
        }

        private void SendToWeb(object payload)
        {
            try
            {
                if (IsDisposed || !IsHandleCreated) return;
                string json = new JavaScriptSerializer().Serialize(payload);
                if (InvokeRequired)
                {
                    BeginInvoke(new Action(delegate
                    {
                        try
                        {
                            if (!IsDisposed && _webView != null && _webView.CoreWebView2 != null)
                                _webView.CoreWebView2.PostWebMessageAsJson(json);
                        }
                        catch { }
                    }));
                }
                else
                {
                    if (_webView != null && _webView.CoreWebView2 != null)
                        _webView.CoreWebView2.PostWebMessageAsJson(json);
                }
            }
            catch { }
        }

        private void OnWebMessageReceived(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                Dictionary<string, object> msg = _json.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson);
                if (msg == null || !msg.ContainsKey("type")) return;
                string type = Convert.ToString(msg["type"]);

                if (type == "engine_started")
                {
                    if (msg.ContainsKey("gpuName")) _gpuName = Convert.ToString(msg["gpuName"]);
                    if (msg.ContainsKey("width")) _physW = Convert.ToInt32(msg["width"]);
                    if (msg.ContainsKey("height")) _physH = Convert.ToInt32(msg["height"]);
                    PushDisplayRefresh();
                }
                else if (type == "textures_ready")
                {
                    if (msg.ContainsKey("loadMs")) _texLoadMs = Convert.ToInt32(msg["loadMs"]);
                    if (msg.ContainsKey("gpuName")) _gpuName = Convert.ToString(msg["gpuName"]);
                    _texturesReadyTcs.TrySetResult(true);
                }
                else if (type == "playback_started")
                {
                    _playbackStarted = true;
                }
                else if (type == "js_error" || type == "engine_error")
                {
                    string errMsg = msg.ContainsKey("message") ? Convert.ToString(msg["message"]) : type;
                    lock (_jsErrors) { _jsErrors.Add(errMsg); }
                    if (type == "engine_error")
                    {
                        EmergencyFailClose("engine_error: " + errMsg);
                    }
                }
                else if (type == "user_skip")
                {
                    BeginExitFade();
                }
                else if (type == "animation_complete")
                {
                    if (!string.IsNullOrEmpty(_opt.ProfilePath))
                    {
                        try
                        {
                            string pDir = Path.GetDirectoryName(_opt.ProfilePath);
                            if (!string.IsNullOrEmpty(pDir)) Directory.CreateDirectory(pDir);
                            List<string> errSnap;
                            lock (_jsErrors) { errSnap = new List<string>(_jsErrors); }
                            Dictionary<string, object> prof = new Dictionary<string, object>
                            {
                                { "displayMode", string.Format("{0}x{1}@{2}Hz", _dispW, _dispH, _dispHz) },
                                { "gpuName", _gpuName },
                                { "textureLoadMs", _texLoadMs },
                                { "jsErrors", errSnap },
                                { "stats", msg.ContainsKey("stats") ? msg["stats"] : null }
                            };
                            File.WriteAllText(_opt.ProfilePath, _json.Serialize(prof), Encoding.UTF8);
                        }
                        catch { }
                    }
                    if (string.IsNullOrEmpty(_opt.VerifyDir) && !_opt.Loop && !_opt.Hold)
                    {
                        BeginExitFade();
                    }
                }
            }
            catch { }
        }

        private void PushDisplayRefresh()
        {
            Dictionary<string, object> payload = new Dictionary<string, object>
            {
                { "type", "host_status" },
                { "refreshHz", _dispHz },
                { "width", _physW },
                { "height", _physH }
            };
            lock (_nodesLock)
            {
                if (_cachedNodes != null) payload["nodes"] = _cachedNodes;
            }
            SendToWeb(payload);
        }

        private void RunHostTelemetryAndLaunch()
        {
            try
            {
                bool netOk = NetworkInterface.GetIsNetworkAvailable();
                bool agyExists = !string.IsNullOrEmpty(_opt.TargetExe) && File.Exists(_opt.TargetExe);
                string agyConfigDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                    ".gemini", "antigravity");
                bool agentOk = Directory.Exists(agyConfigDir);

                Dictionary<string, object> nodes = new Dictionary<string, object>
                {
                    { "network", netOk ? "ONLINE" : "LOCAL" },
                    { "bridge", agyExists ? "LINKED" : "READY" },
                    { "agent", agentOk ? "ACTIVE" : "READY" },
                    { "system", "ONLINE" }
                };
                lock (_nodesLock) { _cachedNodes = nodes; }
                SendToWeb(new Dictionary<string, object>
                {
                    { "type", "host_status" },
                    { "refreshHz", _dispHz },
                    { "nodes", nodes }
                });

                // Launch Antigravity at Normal priority after opening reveal so Electron child processes
                // are NEVER permanently inherited at BelowNormal priority.
                if (!_opt.Preview)
                {
                    Thread.Sleep(2400);
                    EnsureTargetLaunched();
                }
            }
            catch { }
        }

        private void EnsureTargetLaunched()
        {
            if (_opt.Preview) return;
            lock (_launchLock)
            {
                if (_targetLaunched) return;
                _targetLaunched = true;
            }

            try
            {
                IntPtr existingHwnd = FindAntigravityMainWindow();
                if (_opt.ActivateIfRunning && existingHwnd != IntPtr.Zero)
                {
                    return;
                }

                if (!string.IsNullOrEmpty(_opt.TargetExe) && File.Exists(_opt.TargetExe))
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = _opt.TargetExe;
                    psi.Arguments = _opt.TargetArgs;
                    psi.WorkingDirectory = Path.GetDirectoryName(_opt.TargetExe);
                    psi.UseShellExecute = true;
                    NativeMethods.AllowSetForegroundWindow(-1);
                    using (Process p = Process.Start(psi))
                    {
                        if (p != null)
                        {
                            try { _cachedTargetPid = p.Id; } catch { }
                        }
                    }
                }
            }
            catch { }
        }

        private IntPtr FindAntigravityMainWindow()
        {
            try
            {
                int cachedPid = _cachedTargetPid;
                if (cachedPid > 0)
                {
                    try
                    {
                        using (Process cp = Process.GetProcessById(cachedPid))
                        {
                            if (!cp.HasExited && cp.MainWindowHandle != IntPtr.Zero)
                                return cp.MainWindowHandle;
                        }
                    }
                    catch { _cachedTargetPid = 0; }
                }

                Process[] procs = Process.GetProcessesByName(_targetProcName);
                try
                {
                    for (int i = 0; i < procs.Length; i++)
                    {
                        try
                        {
                            IntPtr h = procs[i].MainWindowHandle;
                            if (h != IntPtr.Zero)
                            {
                                _cachedTargetPid = procs[i].Id;
                                return h;
                            }
                        }
                        catch { }
                    }
                }
                finally
                {
                    for (int i = 0; i < procs.Length; i++)
                    {
                        try { procs[i].Dispose(); } catch { }
                    }
                }
            }
            catch { }
            return IntPtr.Zero;
        }

        private void BringAntigravityToFrontBehindSplash()
        {
            if (_opt.Preview) return;
            try
            {
                IntPtr hwnd = FindAntigravityMainWindow();
                if (hwnd != IntPtr.Zero)
                {
                    NativeMethods.AllowSetForegroundWindow(-1);
                    if (NativeMethods.IsIconic(hwnd))
                    {
                        NativeMethods.ShowWindow(hwnd, 9); // SW_RESTORE
                    }
                    else
                    {
                        NativeMethods.ShowWindow(hwnd, 5); // SW_SHOW
                    }
                    NativeMethods.SetForegroundWindow(hwnd);
                }
            }
            catch { }
        }

        private void BeginExitFade()
        {
            if (InvokeRequired)
            {
                try
                {
                    if (!IsDisposed && IsHandleCreated)
                        BeginInvoke(new Action(BeginExitFade));
                }
                catch { }
                return;
            }

            if (_closingStarted) return;
            _closingStarted = true;
            _closingStartedAtSec = _sessionSw.Elapsed.TotalSeconds;

            if (!_opt.Preview)
            {
                EnsureTargetLaunched();
                BringAntigravityToFrontBehindSplash();
            }

            Task.Run(async delegate
            {
                Stopwatch sw = Stopwatch.StartNew();
                double fadeMs = 460.0;
                while (sw.Elapsed.TotalMilliseconds < fadeMs)
                {
                    double p = sw.Elapsed.TotalMilliseconds / fadeMs;
                    double alpha = Math.Max(0.0, 1.0 - (p * p * (3.0 - 2.0 * p)));
                    try
                    {
                        if (!IsDisposed)
                        {
                            BeginInvoke(new Action(delegate
                            {
                                if (!IsDisposed) Opacity = alpha;
                            }));
                        }
                    }
                    catch { break; }

                    int hr = NativeMethods.DwmFlush();
                    if (hr != 0) await Task.Delay(6);
                    else await Task.Yield();
                }

                try
                {
                    if (!IsDisposed)
                    {
                        BeginInvoke(new Action(delegate
                        {
                            if (!IsDisposed)
                            {
                                TopMost = false;
                                if (!_opt.Preview) BringAntigravityToFrontBehindSplash();
                                Opacity = 0.0;
                                Close();
                            }
                        }));
                    }
                }
                catch { }
            });
        }

        private async Task RunVerificationSuiteAsync(string outDir)
        {
            Directory.CreateDirectory(outDir);
            await Task.WhenAny(_texturesReadyTcs.Task, Task.Delay(12000));

            await Task.Delay(2600);

            string statsJson = "{}";
            try
            {
                statsJson = await _webView.CoreWebView2.ExecuteScriptAsync("JSON.stringify(window.__antigravity.getStats())");
                if (statsJson != null && statsJson.Length >= 2 && statsJson[0] == '"')
                {
                    statsJson = _json.Deserialize<string>(statsJson);
                }
            }
            catch { }

            double[] timestamps = new double[] { 1.4, 3.2, 4.9, 6.4, 8.3, 10.1, 11.4 };
            for (int i = 0; i < timestamps.Length; i++)
            {
                double ts = timestamps[i];
                string cmd = string.Format(
                    System.Globalization.CultureInfo.InvariantCulture,
                    "window.__antigravity.seekTo({0}); 'ok';",
                    ts);
                await _webView.CoreWebView2.ExecuteScriptAsync(cmd);
                await Task.Delay(180);

                string pngPath = Path.Combine(
                    outDir,
                    string.Format(System.Globalization.CultureInfo.InvariantCulture, "frame_{0:00}_{1:0.0}s.png", i + 1, ts));
                using (FileStream fs = new FileStream(pngPath, FileMode.Create, FileAccess.Write))
                {
                    await _webView.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, fs);
                }
            }

            List<string> errSnap;
            lock (_jsErrors) { errSnap = new List<string>(_jsErrors); }
            Dictionary<string, object> report = new Dictionary<string, object>
            {
                { "displayMode", string.Format("{0}x{1}@{2}Hz", _dispW, _dispH, _dispHz) },
                { "physicalCanvas", string.Format("{0}x{1}", _physW, _physH) },
                { "gpuName", _gpuName },
                { "textureLoadMs", _texLoadMs },
                { "navStatus", _navStatus },
                { "jsErrors", errSnap },
                { "virtualHost", "appassets.antigravity" },
                { "runtimeStats", statsJson },
                { "capturedFrames", timestamps.Length }
            };
            File.WriteAllText(Path.Combine(outDir, "telemetry.json"), _json.Serialize(report), Encoding.UTF8);

            await Task.Delay(120);
            Close();
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            try { Process.GetCurrentProcess().PriorityClass = ProcessPriorityClass.AboveNormal; } catch { }

            try
            {
                if (!NativeMethods.SetProcessDpiAwarenessContext(NativeMethods.DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2))
                {
                    NativeMethods.SetProcessDPIAware();
                }
            }
            catch
            {
                try { NativeMethods.SetProcessDPIAware(); } catch { }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            LaunchOptions opt = LaunchOptions.Parse(args);
            bool enforceSingleInstance = !opt.Preview && string.IsNullOrEmpty(opt.VerifyDir) && string.IsNullOrEmpty(opt.ProfilePath);
            Mutex singleMutex = null;
            try
            {
                if (enforceSingleInstance)
                {
                    bool createdNew;
                    singleMutex = new Mutex(true, "Local\\AntigravitySplashV1_SingleInstance", out createdNew);
                    if (!createdNew) return;
                }

                using (SplashForm form = new SplashForm(opt))
                {
                    Application.Run(form);
                }
            }
            finally
            {
                if (singleMutex != null)
                {
                    try { singleMutex.ReleaseMutex(); } catch { }
                    singleMutex.Dispose();
                }
            }
        }
    }
}
