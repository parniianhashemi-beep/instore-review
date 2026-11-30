using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Windows.Forms;

internal static class Launcher
{
    private const string Title = "Longtail Workspace";
    private static readonly byte[] Entropy = { 0x4C, 0x54, 0x57, 0x53, 0x31 };
    private static readonly object LogLock = new object();
    private static string LogPath = "";

    [STAThread]
    private static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--protect") { Protect(); return; }
        if (args.Length > 0 && args[0] == "--unprotect") { Unprotect(); return; }
        try { Run(); }
        catch (Exception) { Show("برنامه باز نشد. Microsoft Edge را بررسی کنید و دوباره تلاش کنید.\n" + LogPath); }
    }

    private static string DataDir()
    {
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Longtail Workspace");
        Directory.CreateDirectory(dir);
        return dir;
    }

    private static string AuthFile()
    {
        return Path.Combine(DataDir(), "auth.bin");
    }

    private static void Protect()
    {
        using (MemoryStream input = new MemoryStream())
        {
            using (Stream stdin = Console.OpenStandardInput()) stdin.CopyTo(input);
            byte[] hidden = ProtectedData.Protect(input.ToArray(), Entropy, DataProtectionScope.CurrentUser);
            File.WriteAllBytes(AuthFile(), hidden);
        }
    }

    private static void Unprotect()
    {
        string path = AuthFile();
        if (!File.Exists(path)) Environment.Exit(1);
        byte[] plain = ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser);
        using (Stream stdout = Console.OpenStandardOutput()) stdout.Write(plain, 0, plain.Length);
    }

    private static void PrepareLog()
    {
        string dir = Path.Combine(DataDir(), "logs");
        Directory.CreateDirectory(dir);
        LogPath = Path.Combine(dir, "server.log");
        if (File.Exists(LogPath) && new FileInfo(LogPath).Length > 512 * 1024)
        {
            string previous = LogPath + ".1";
            if (File.Exists(previous)) File.Delete(previous);
            File.Move(LogPath, previous);
        }
    }

    private static void AppendLog(string line)
    {
        if (line == null || LogPath.Length == 0) return;
        lock (LogLock)
        {
            File.AppendAllText(LogPath, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + line + Environment.NewLine, Encoding.UTF8);
        }
    }

    private static void Run()
    {
        PrepareLog();
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string node = Path.Combine(root, "node.exe");
        string server = Path.Combine(root, "desktop", "server.mjs");
        if (!File.Exists(node) || !File.Exists(server)) { Show("فایل‌های برنامه کامل نصب نشده‌اند.\n" + LogPath); return; }

        int port;
        bool reuse;
        if (!ChoosePort(out port, out reuse)) { Show("پورت آزادی برای برنامه پیدا نشد.\n" + LogPath); return; }

        Process process = null;
        if (!reuse)
        {
            ProcessStartInfo start = new ProcessStartInfo(node, "\"" + server + "\"")
            {
                WorkingDirectory = root,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true
            };
            start.EnvironmentVariables["PORT"] = port.ToString();
            start.EnvironmentVariables["NODE_ENV"] = "production";
            start.EnvironmentVariables["LONGTAIL_DESKTOP"] = "1";
            process = Process.Start(start);
            process.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) { AppendLog(e.Data); };
            process.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) { AppendLog(e.Data); };
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();
            AppendLog("starting on port " + port);
            if (!WaitReady(process, port))
            {
                Show("برنامه به موقع آماده نشد.\n" + LogPath);
                try { if (!process.HasExited) process.Kill(); } catch (Exception) { }
                return;
            }
        }

        string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe");
        if (!File.Exists(edge)) edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe");
        if (!File.Exists(edge))
        {
            Show("برای پنجرهٔ برنامه، Microsoft Edge باید نصب باشد.\n" + LogPath);
            if (process != null) try { if (!process.HasExited) process.Kill(); } catch (Exception) { }
            return;
        }
        string profile = Path.Combine(DataDir(), "edge-profile");
        Directory.CreateDirectory(profile);
        string edgeArgs = "--user-data-dir=\"" + profile + "\" --no-proxy-server --proxy-bypass-list=127.0.0.1;localhost --app=\"http://127.0.0.1:" + port + "/\"";
        using (Process window = Process.Start(edge, edgeArgs)) window.WaitForExit();
        if (process != null) try { if (!process.HasExited) process.Kill(); } catch (Exception) { }
    }

    private static bool ChoosePort(out int port, out bool reuse)
    {
        bool ours;
        if (Probe(4173, out ours) && ours) { port = 4173; reuse = true; return true; }
        if (!IsListening(4173)) { port = 4173; reuse = false; return true; }
        for (int candidate = 4174; candidate <= 4273; candidate++)
        {
            if (!IsListening(candidate)) { port = candidate; reuse = false; return true; }
        }
        port = 0;
        reuse = false;
        return false;
    }

    private static bool IsListening(int port)
    {
        TcpClient client = new TcpClient();
        try
        {
            IAsyncResult result = client.BeginConnect(IPAddress.Loopback, port, null, null);
            if (!result.AsyncWaitHandle.WaitOne(300)) return false;
            client.EndConnect(result);
            return true;
        }
        catch (Exception)
        {
            return false;
        }
        finally
        {
            try { client.Close(); } catch (Exception) { }
        }
    }

    private static bool WaitReady(Process process, int port)
    {
        DateTime deadline = DateTime.UtcNow.AddSeconds(60);
        while (DateTime.UtcNow < deadline)
        {
            if (process.HasExited) return false;
            bool ours;
            if (Probe(port, out ours)) return true;
            System.Threading.Thread.Sleep(250);
        }
        return false;
    }

    private static bool Probe(int port, out bool ours)
    {
        ours = false;
        HttpWebResponse response = null;
        try
        {
            HttpWebRequest request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/healthz");
            request.Proxy = new WebProxy();
            request.AllowAutoRedirect = false;
            request.Timeout = 1000;
            request.ReadWriteTimeout = 1000;
            request.Method = "GET";
            response = (HttpWebResponse)request.GetResponse();
            ours = response.Headers["X-Longtail-Workspace"] == "1";
            return true;
        }
        catch (WebException ex)
        {
            response = ex.Response as HttpWebResponse;
            if (response == null) return false;
            ours = response.Headers["X-Longtail-Workspace"] == "1";
            return true;
        }
        catch (Exception)
        {
            return false;
        }
        finally
        {
            if (response != null) response.Close();
        }
    }

    private static void Show(string message)
    {
        MessageBox.Show(message, Title, MessageBoxButtons.OK, MessageBoxIcon.Information,
            MessageBoxDefaultButton.Button1, MessageBoxOptions.RightAlign | MessageBoxOptions.RtlReading);
    }
}
