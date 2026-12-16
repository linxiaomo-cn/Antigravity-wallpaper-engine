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

namespace AntigravitySplashV2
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

        [DllImport("user32.dll")]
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

    internal sealed class IncrementalUtf8LogReader
    {
        private readonly string _path;
        private long _offset;
        private readonly Decoder _decoder = Encoding.UTF8.GetDecoder();
        private string _carry = string.Empty;

        public IncrementalUtf8LogReader(string path, long startOffset)
        {
            _path = path;
            _offset = startOffset;
        }

        public string ReadAppended()
        {
            if (string.IsNullOrEmpty(_path)) return string.Empty;
            try
            {
                if (!File.Exists(_path)) return string.Empty;
                using (FileStream fs = new FileStream(_path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                {
                    long len = fs.Length;
                    if (len < _offset)
                    {
                        _offset = 0;
                        _decoder.Reset();
                        _carry = string.Empty;
                    }
                    if (len <= _offset) return string.Empty;

                    int totalBudget = 262144;
                    StringBuilder sb = new StringBuilder();
                    if (_carry.Length > 0) sb.Append(_carry);

                    byte[] buf = new byte[16384];
                    char[] chars = new char[16385];
                    fs.Seek(_offset, SeekOrigin.Begin);
                    int remaining = (int)Math.Min((long)totalBudget, len - _offset);
                    while (remaining > 0)
                    {
                        int toRead = Math.Min(buf.Length, remaining);
                        int read = fs.Read(buf, 0, toRead);
                        if (read <= 0) break;
                        _offset += read;
                        remaining -= read;
                        int cLen = _decoder.GetChars(buf, 0, read, chars, 0, false);
                        if (cLen > 0) sb.Append(chars, 0, cLen);
                    }

                    string text = sb.ToString();
                    int lastNl = text.LastIndexOf('\n');
                    if (lastNl >= 0)
                    {
                        _carry = text.Substring(lastNl + 1);
                        if (_carry.Length > 512) _carry = _carry.Substring(_carry.Length - 512);
                    }
                    else
                    {
                        _carry = text.Length > 512 ? text.Substring(text.Length - 512) : text;
                    }
                    return text;
                }
            }
            catch { return string.Empty; }
        }
    }

    internal sealed class LaunchOptions
    {
        public bool Preview = false;
        public bool Loop = false;
        public bool ShowFps = false;
        public bool Hold = false;
        public bool Mute = false;
        public bool ForceFull = false;
        public double SimulateReadySec = -1.0;
        public double Duration = 15.0;
        public string VerifyDir = null;
        public string ProfilePath = null;
        public string TargetExe = null;
        public string TargetArgs = "--remote-debugging-port=0";
        public bool ActivateIfRunning = true;

        public static LaunchOptions Parse(string[] args)
        {
            LaunchOptions opt = new LaunchOptions();
            opt.TargetExe = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Programs", "antigravity", "Antigravity.exe");

            List<string> passthrough = new List<string>();
            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i];
                string low = a.ToLowerInvariant();
                if (low == "--preview" || low == "-p") opt.Preview = true;
                else if (low == "--loop" || low == "-l") { opt.Loop = true; opt.Preview = true; }
                else if (low == "--fps" || low == "-f") opt.ShowFps = true;
                else if (low == "--mute" || low == "-m") opt.Mute = true;
                else if (low == "--full") opt.ForceFull = true;
                else if (low == "--hold") { opt.Hold = true; opt.Preview = true; }
                else if (low == "--force-launch") opt.ActivateIfRunning = false;
                else if (low.StartsWith("--simulate-ready="))
                {
                    double sr;
                    if (double.TryParse(a.Substring("--simulate-ready=".Length), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out sr) && sr >= 0.0)
                        opt.SimulateReadySec = sr;
                }
                else if (low.StartsWith("--duration="))
                {
                    double d;
                    if (double.TryParse(a.Substring("--duration=".Length), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out d) && d >= 6.0)
                        opt.Duration = d;
                }
                else if (low.StartsWith("--verify="))
                {
                    opt.VerifyDir = a.Substring("--verify=".Length).Trim('"');
                    opt.Preview = true;
                    opt.Mute = true;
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
                if (c == ' ' || c == '\t' || c == '"')
                {
                    needsQuotes = true;
                    break;
                }
            }
            if (!needsQuotes) return arg;
            StringBuilder sb = new StringBuilder();
            sb.Append('"');
            int backslashes = 0;
            for (int i = 0; i < arg.Length; i++)
            {
                char c = arg[i];
                if (c == '\\')
                {
                    backslashes++;
                }
                else if (c == '"')
                {
                    sb.Append('\\', backslashes * 2 + 1);
                    sb.Append('"');
                    backslashes = 0;
                }
                else
                {
                    if (backslashes > 0)
                    {
                        sb.Append('\\', backslashes);
                        backslashes = 0;
                    }
                    sb.Append(c);
                }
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
        private volatile bool _closingStarted = false;
        private bool _targetLaunched = false;
        private bool _wasAlreadyRunningAtLaunch = false;
        private readonly object _launchLock = new object();
        private int _cachedTargetPid = 0;
        private bool _pluginsReadySent = false;
        private volatile bool _playbackStarted = false;
        private double _closingStartedAtSec = -1.0;
        private Dictionary<string, object> _cachedNodes = null;
        private readonly object _nodesLock = new object();
        private string _ptLogPath = null;
        private IncrementalUtf8LogReader _ptLogReader = null;
        private bool _expectPowertools = false;
        private string _themeLogPath = null;
        private IncrementalUtf8LogReader _themeLogReader = null;
        private bool _expectTheme = false;
        private bool _expectThemeScene = false;
        private readonly Stopwatch _sessionSw = Stopwatch.StartNew();
        private double _diagWinSec = -1;
        private double _diagPtSec = -1;
        private double _diagThemeAttachSec = -1;
        private double _diagThemeSceneSec = -1;
        private double _diagThemeVisualSec = -1;
        private double _diagPluginsReadySec = -1;
        private int _dispW;
        private int _dispH;
        private int _dispHz;
        private TaskCompletionSource<bool> _texturesReadyTcs = new TaskCompletionSource<bool>();
        private TaskCompletionSource<bool> _playbackStartedTcs = new TaskCompletionSource<bool>();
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
            Text = "ANTIGRAVITY × GEMINI";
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

        private void OnWatchdogTick(object sender, EventArgs e)
        {
            if (IsDisposed) return;
            double sec = _sessionSw.Elapsed.TotalSeconds;
            if (_closingStarted)
            {
                if (_closingStartedAtSec >= 0 && (sec - _closingStartedAtSec) > 3.0)
                {
                    EmergencyFailClose("Exit fade watchdog timeout");
                }
                return;
            }
            if (!_playbackStarted && sec > 10.0)
            {
                EmergencyFailClose("Watchdog: WebView2/WebGL failed to start playback within 10s");
            }
            else if (sec > _opt.Duration + 6.0)
            {
                BeginExitFade(false);
            }
        }

        private void WriteErrorLog(string message)
        {
            try
            {
                string dir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AntigravitySplashV2");
                Directory.CreateDirectory(dir);
                string line = string.Format("[{0}] {1}{2}", DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss.fff"), message, Environment.NewLine);
                File.AppendAllText(Path.Combine(dir, "splash_v2_error.log"), line, Encoding.UTF8);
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

        private void OnFormDeactivate(object sender, EventArgs e)
        {
            // Keep fullscreen splash pinned visually on top while Antigravity initializes underneath!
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
            else if (e.KeyCode == Keys.M && !_webView.Focused)
            {
                e.Handled = true;
                SendToWeb(new Dictionary<string, object> { { "type", "toggle_mute" } });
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
                    "AntigravitySplashV2", "WebView2Cache");
                Directory.CreateDirectory(userDataDir);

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

                bool smartExitEnabled = (!_opt.Preview && !_opt.Loop && !_opt.Hold && !_opt.ForceFull && string.IsNullOrEmpty(_opt.VerifyDir))
                    || (_opt.SimulateReadySec >= 0.0);

                string query = string.Format(
                    "duration={0}&preview={1}&loop={2}&fps={3}&hold={4}&mute={5}&smartExit={6}",
                    _opt.Duration.ToString(System.Globalization.CultureInfo.InvariantCulture),
                    _opt.Preview ? "1" : "0",
                    _opt.Loop ? "1" : "0",
                    _opt.ShowFps ? "1" : "0",
                    _opt.Hold ? "1" : "0",
                    _opt.Mute ? "1" : "0",
                    smartExitEnabled ? "1" : "0");

                core.Navigate("https://appassets.antigravity/index.html?" + query);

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
                    _playbackStartedTcs.TrySetResult(true);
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
                    bool isEarlyExit = msg.ContainsKey("earlyExit") && Convert.ToBoolean(msg["earlyExit"]);
                    WriteLastLaunchDiag(
                        isEarlyExit,
                        msg.ContainsKey("readyAtSec") ? msg["readyAtSec"] : null,
                        msg.ContainsKey("exitAtSec") ? msg["exitAtSec"] : null);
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
                                { "edition", "V2-Hakimi-Gemini-15s" },
                                { "displayMode", string.Format("{0}x{1}@{2}Hz", _dispW, _dispH, _dispHz) },
                                { "gpuName", _gpuName },
                                { "textureLoadMs", _texLoadMs },
                                { "earlyExit", isEarlyExit },
                                { "readyAtSec", msg.ContainsKey("readyAtSec") ? msg["readyAtSec"] : null },
                                { "exitAtSec", msg.ContainsKey("exitAtSec") ? msg["exitAtSec"] : null },
                                { "jsErrors", errSnap },
                                { "stats", msg.ContainsKey("stats") ? msg["stats"] : null }
                            };
                            File.WriteAllText(_opt.ProfilePath, _json.Serialize(prof), Encoding.UTF8);
                        }
                        catch { }
                    }
                    if (string.IsNullOrEmpty(_opt.VerifyDir) && !_opt.Loop && !_opt.Hold)
                    {
                        BeginExitFade(isEarlyExit);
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

                // Simulation hook for previewing/verifying smart early-exit without touching live Antigravity
                if (_opt.SimulateReadySec >= 0.0)
                {
                    Task.WhenAny(_playbackStartedTcs.Task, Task.Delay(2500)).Wait();
                    int waitMs = Math.Max(0, (int)Math.Round(_opt.SimulateReadySec * 1000.0));
                    if (waitMs > 0) Thread.Sleep(waitMs);
                    if (!_closingStarted && !_pluginsReadySent)
                    {
                        _pluginsReadySent = true;
                        SendToWeb(new Dictionary<string, object>
                        {
                            { "type", "plugins_ready" },
                            { "powertools", true },
                            { "theme", true },
                            { "simulated", true }
                        });
                    }
                    return;
                }

                // Launch Antigravity at FULL Normal priority right after our black-screen GPU pre-warm
                // completes (~0.35s into playback!), then monitor BOTH agy-powertools & custom-theme
                // sidecar logs in background (0ms GPU/UI overhead) to trigger Smart Early-Exit once ready!
                if (!_opt.Preview)
                {
                    PreparePluginLogProbes();
                    Task.WhenAny(_playbackStartedTcs.Task, Task.Delay(1800)).Wait();
                    Thread.Sleep(350);
                    EnsureTargetLaunched();

                    bool winPinned = false;
                    bool ptReady = !_expectPowertools || _wasAlreadyRunningAtLaunch;
                    bool themeAttached = !_expectTheme || _wasAlreadyRunningAtLaunch;
                    bool themeVisualReady = !_expectTheme || !_expectThemeScene || _wasAlreadyRunningAtLaunch;

                    // Poll every 150ms on this background thread, scaled to configured duration
                    int maxPolls = Math.Max(40, (int)Math.Ceiling((_opt.Duration + 1.0) * 1000.0 / 150.0));
                    for (int i = 0; i < maxPolls && !_closingStarted; i++)
                    {
                        Thread.Sleep(150);

                        bool winFound = FindAntigravityMainWindow() != IntPtr.Zero;
                        if (winFound && !winPinned)
                        {
                            winPinned = true;
                            _diagWinSec = _sessionSw.Elapsed.TotalSeconds;
                            try
                            {
                                if (!IsDisposed)
                                {
                                    BeginInvoke(new Action(delegate
                                    {
                                        if (!_closingStarted && !IsDisposed && IsHandleCreated)
                                        {
                                            NativeMethods.SetWindowPos(
                                                Handle,
                                                NativeMethods.HWND_TOPMOST,
                                                0, 0, 0, 0,
                                                NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE | NativeMethods.SWP_NOACTIVATE);
                                            Activate();
                                        }
                                    }));
                                }
                            }
                            catch { }
                        }

                        if (!_opt.ForceFull && !_pluginsReadySent)
                        {
                            if (!ptReady && _ptLogReader != null)
                            {
                                string tail = _ptLogReader.ReadAppended();
                                if (tail.IndexOf("\u5df2\u63a5\u5165\u539f\u751f\u8f93\u5165\u6846", StringComparison.Ordinal) >= 0 ||
                                    tail.IndexOf("\u5df2\u6062\u590d\u539f\u751f\u8f93\u5165\u6846", StringComparison.Ordinal) >= 0)
                                {
                                    ptReady = true;
                                    _diagPtSec = _sessionSw.Elapsed.TotalSeconds;
                                }
                            }

                            if ((!themeAttached || !themeVisualReady) && _themeLogReader != null)
                            {
                                string tail = _themeLogReader.ReadAppended();
                                if (!themeAttached && tail.IndexOf("Attached target ", StringComparison.Ordinal) >= 0)
                                {
                                    themeAttached = true;
                                    _diagThemeAttachSec = _sessionSw.Elapsed.TotalSeconds;
                                }
                                if (_diagThemeSceneSec < 0 && tail.IndexOf("Scene ready ", StringComparison.Ordinal) >= 0)
                                {
                                    _diagThemeSceneSec = _sessionSw.Elapsed.TotalSeconds;
                                }
                                if (!themeVisualReady && tail.IndexOf("Visual ready", StringComparison.Ordinal) >= 0)
                                {
                                    themeVisualReady = true;
                                    _diagThemeVisualSec = _sessionSw.Elapsed.TotalSeconds;
                                }
                            }

                            if (winFound && ptReady && themeAttached && themeVisualReady)
                            {
                                // Brief settle after real wallpaper opacity=1 & autoContrast completion
                                Thread.Sleep(_expectThemeScene ? 220 : 350);
                                if (!_closingStarted)
                                {
                                    _pluginsReadySent = true;
                                    _diagPluginsReadySec = _sessionSw.Elapsed.TotalSeconds;
                                    SendToWeb(new Dictionary<string, object>
                                    {
                                        { "type", "plugins_ready" },
                                        { "powertools", ptReady },
                                        { "theme", themeAttached },
                                        { "visual", themeVisualReady }
                                    });
                                }
                                break;
                            }
                        }
                        else if (winPinned && _opt.ForceFull)
                        {
                            break;
                        }
                    }
                }
            }
            catch { }
        }

        private void PreparePluginLogProbes()
        {
            try
            {
                JavaScriptSerializer localJson = new JavaScriptSerializer();
                string userProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                string geminiDir = Path.Combine(userProfile, ".gemini");
                string pluginsRoot = Path.Combine(geminiDir, "config", "plugins");
                string configJsonPath = Path.Combine(geminiDir, "config", "config.json");

                Dictionary<string, object> cfg = null;
                try
                {
                    if (File.Exists(configJsonPath))
                        cfg = localJson.Deserialize<Dictionary<string, object>>(File.ReadAllText(configJsonPath, Encoding.UTF8));
                }
                catch { }

                // 1. Check agy-powertools plugin & sidecar log
                string ptPluginDir = Path.Combine(pluginsRoot, "agy-powertools");
                _expectPowertools = Directory.Exists(ptPluginDir)
                    && !IsPluginOrSidecarDisabled(cfg, "agy-powertools", "agy-powertools/inspector");
                _ptLogPath = Path.Combine(geminiDir, "antigravity", "sidecar_data", "agy-powertools", "inspector", "logs", "sidecar.log");
                _ptLogReader = new IncrementalUtf8LogReader(_ptLogPath, GetFileLengthSafe(_ptLogPath));

                // 2. Check antigravity-custom-theme-plugin & resolve daemon.log dynamically from sidecar.json
                string themePluginDir = Path.Combine(pluginsRoot, "antigravity-custom-theme-plugin");
                _expectTheme = Directory.Exists(themePluginDir)
                    && !IsPluginOrSidecarDisabled(cfg, "antigravity-custom-theme-plugin", "antigravity-custom-theme-plugin/theme-engine");

                string themeSidecarJson = Path.Combine(themePluginDir, "sidecars", "theme-engine", "sidecar.json");
                string resolvedThemeLog = null;
                try
                {
                    if (File.Exists(themeSidecarJson))
                    {
                        Dictionary<string, object> sc = localJson.Deserialize<Dictionary<string, object>>(File.ReadAllText(themeSidecarJson, Encoding.UTF8));
                        if (sc != null && sc.ContainsKey("args"))
                        {
                            System.Collections.ArrayList arr = sc["args"] as System.Collections.ArrayList;
                            object[] objArr = sc["args"] as object[];
                            string scriptPath = null;
                            if (arr != null && arr.Count > 0) scriptPath = Convert.ToString(arr[0]);
                            else if (objArr != null && objArr.Length > 0) scriptPath = Convert.ToString(objArr[0]);
                            if (!string.IsNullOrEmpty(scriptPath))
                            {
                                string daemonDir = Path.GetDirectoryName(scriptPath);
                                string themeRoot = !string.IsNullOrEmpty(daemonDir) ? Path.GetDirectoryName(daemonDir) : null;
                                if (!string.IsNullOrEmpty(themeRoot))
                                    resolvedThemeLog = Path.Combine(themeRoot, "daemon.log");
                            }
                        }
                    }
                }
                catch { }

                if (string.IsNullOrEmpty(resolvedThemeLog))
                {
                    DirectoryInfo parent = Directory.GetParent(_baseDir.TrimEnd('\\', '/'));
                    if (parent != null)
                    {
                        string localLayoutLog = Path.Combine(parent.FullName, "antigravity-custom-theme", "daemon.log");
                        DirectoryInfo grandParent = Directory.GetParent(parent.FullName);
                        string repoLayoutLog = grandParent != null ? Path.Combine(grandParent.FullName, "daemon.log") : null;
                        if (File.Exists(localLayoutLog))
                            resolvedThemeLog = localLayoutLog;
                        else if (!string.IsNullOrEmpty(repoLayoutLog) && File.Exists(repoLayoutLog))
                            resolvedThemeLog = repoLayoutLog;
                        else
                            resolvedThemeLog = localLayoutLog;
                    }
                }

                _themeLogPath = resolvedThemeLog;
                _themeLogReader = !string.IsNullOrEmpty(_themeLogPath)
                    ? new IncrementalUtf8LogReader(_themeLogPath, GetFileLengthSafe(_themeLogPath))
                    : null;
                if (string.IsNullOrEmpty(_themeLogPath)) _expectTheme = false;

                // Also inspect theme_config.json next to daemon.log to check if a live 3D scene wallpaper is enabled!
                _expectThemeScene = false;
                if (_expectTheme && !string.IsNullOrEmpty(_themeLogPath))
                {
                    try
                    {
                        string themeCfgPath = Path.Combine(Path.GetDirectoryName(_themeLogPath), "theme_config.json");
                        if (File.Exists(themeCfgPath))
                        {
                            Dictionary<string, object> tcfg = localJson.Deserialize<Dictionary<string, object>>(File.ReadAllText(themeCfgPath, Encoding.UTF8));
                            bool wpOn = tcfg != null && (!tcfg.ContainsKey("wpEnabled") || tcfg["wpEnabled"] == null || Convert.ToBoolean(tcfg["wpEnabled"]));
                            if (wpOn && tcfg.ContainsKey("liveWp"))
                            {
                                Dictionary<string, object> lwp = tcfg["liveWp"] as Dictionary<string, object>;
                                if (lwp != null)
                                {
                                    bool hasId = lwp.ContainsKey("id") && !string.IsNullOrEmpty(Convert.ToString(lwp["id"]));
                                    bool hasRel = lwp.ContainsKey("relFile") && !string.IsNullOrEmpty(Convert.ToString(lwp["relFile"]));
                                    if (hasId || hasRel)
                                    {
                                        string cat = lwp.ContainsKey("category") ? Convert.ToString(lwp["category"]).ToLowerInvariant() : "";
                                        string typ = lwp.ContainsKey("type") ? Convert.ToString(lwp["type"]).ToLowerInvariant() : "";
                                        if (cat == "scene" || typ == "image") _expectThemeScene = true;
                                    }
                                }
                            }
                        }
                    }
                    catch { }
                }
            }
            catch { }
        }

        private void WriteLastLaunchDiag(bool isEarlyExit, object readyAtSec, object exitAtSec)
        {
            if (_opt.Preview && _opt.SimulateReadySec < 0.0) return;
            try
            {
                string dir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "AntigravitySplashV2");
                Directory.CreateDirectory(dir);
                Dictionary<string, object> diag = new Dictionary<string, object>
                {
                    { "timestamp", DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss.fff") },
                    { "wasAlreadyRunning", _wasAlreadyRunningAtLaunch },
                    { "expectPowertools", _expectPowertools },
                    { "expectTheme", _expectTheme },
                    { "expectThemeScene", _expectThemeScene },
                    { "winFoundSec", Math.Round(_diagWinSec, 2) },
                    { "ptReadySec", Math.Round(_diagPtSec, 2) },
                    { "themeAttachSec", Math.Round(_diagThemeAttachSec, 2) },
                    { "themeSceneSec", Math.Round(_diagThemeSceneSec, 2) },
                    { "themeVisualSec", Math.Round(_diagThemeVisualSec, 2) },
                    { "pluginsReadySentSec", Math.Round(_diagPluginsReadySec, 2) },
                    { "earlyExit", isEarlyExit },
                    { "readyAtSec", readyAtSec },
                    { "exitAtSec", exitAtSec }
                };
                File.WriteAllText(Path.Combine(dir, "last_launch.log"), new JavaScriptSerializer().Serialize(diag), Encoding.UTF8);
            }
            catch { }
        }

        private static bool IsPluginOrSidecarDisabled(Dictionary<string, object> cfg, string pluginKey, string sidecarKey)
        {
            if (cfg == null) return false;
            try
            {
                if (cfg.ContainsKey("plugins"))
                {
                    Dictionary<string, object> plugins = cfg["plugins"] as Dictionary<string, object>;
                    if (plugins != null && plugins.ContainsKey(pluginKey))
                    {
                        Dictionary<string, object> entry = plugins[pluginKey] as Dictionary<string, object>;
                        if (entry != null && entry.ContainsKey("enabled") && !Convert.ToBoolean(entry["enabled"]))
                            return true;
                    }
                }
                if (cfg.ContainsKey("sidecars"))
                {
                    Dictionary<string, object> sidecars = cfg["sidecars"] as Dictionary<string, object>;
                    if (sidecars != null && sidecars.ContainsKey(sidecarKey))
                    {
                        Dictionary<string, object> entry = sidecars[sidecarKey] as Dictionary<string, object>;
                        if (entry != null && entry.ContainsKey("enabled") && !Convert.ToBoolean(entry["enabled"]))
                            return true;
                    }
                }
            }
            catch { }
            return false;
        }

        private static long GetFileLengthSafe(string path)
        {
            try
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                    return new FileInfo(path).Length;
            }
            catch { }
            return 0;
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
                    _wasAlreadyRunningAtLaunch = true;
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
                    if (NativeMethods.IsIconic(hwnd)) NativeMethods.ShowWindow(hwnd, 9);
                    else NativeMethods.ShowWindow(hwnd, 5);
                    NativeMethods.SetForegroundWindow(hwnd);
                }
            }
            catch { }
        }

        private void BeginExitFade()
        {
            BeginExitFade(false);
        }

        private void BeginExitFade(bool lushEarlyExit)
        {
            if (InvokeRequired)
            {
                try
                {
                    if (!IsDisposed && IsHandleCreated)
                        BeginInvoke(new Action(delegate { BeginExitFade(lushEarlyExit); }));
                }
                catch { }
                return;
            }

            if (_closingStarted) return;
            _closingStarted = true;
            _closingStartedAtSec = _sessionSw.Elapsed.TotalSeconds;

            int audioFadeMs = lushEarlyExit ? 780 : 380;
            double visualFadeMs = lushEarlyExit ? 620.0 : 460.0;

            // Synchronize smooth audio fade-out with DwmFlush visual alpha dissolve
            SendToWeb(new Dictionary<string, object> { { "type", "audio_fade_out" }, { "durationMs", audioFadeMs } });

            if (!_opt.Preview)
            {
                EnsureTargetLaunched();
                BringAntigravityToFrontBehindSplash();
            }

            Task.Run(async delegate
            {
                Stopwatch sw = Stopwatch.StartNew();
                while (sw.Elapsed.TotalMilliseconds < visualFadeMs)
                {
                    double p = sw.Elapsed.TotalMilliseconds / visualFadeMs;
                    double alpha = Math.Max(0.0, 1.0 - (p * p * (3.0 - 2.0 * p)));
                    try
                    {
                        if (!IsDisposed)
                        {
                            BeginInvoke(new Action(delegate { if (!IsDisposed) Opacity = alpha; }));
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
            await Task.Delay(1600);

            // Capture 8 signature V2 choreography frames!
            double[] timestamps = new double[] { 1.35, 4.85, 5.55, 6.02, 6.75, 8.60, 11.40, 14.15 };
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
                    string.Format(System.Globalization.CultureInfo.InvariantCulture, "v2_frame_{0:00}_{1:0.00}s.png", i + 1, ts));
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
                    NativeMethods.SetProcessDPIAware();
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
                    singleMutex = new Mutex(true, "Local\\AntigravitySplashV2_SingleInstance", out createdNew);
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
