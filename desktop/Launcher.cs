using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Windows.Forms;

internal static class Launcher
{
    private const string Title = "Longtail Workspace";
    private static readonly byte[] Entropy = { 0x4C, 0x54, 0x57, 0x53, 0x31 };

    [STAThread]
    private static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--protect") { Protect(); return; }
        if (args.Length > 0 && args[0] == "--unprotect") { Unprotect(); return; }
        try { Run(); }
        catch (Exception) { Show("برنامه باز نشد. Microsoft Edge را بررسی کنید و دوباره تلاش کنید."); }
    }

    private static string AuthFile()
    {
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Longtail Workspace");
        Directory.CreateDirectory(dir);
        return Path.Combine(dir, "auth.bin");
    }

    private static void Protect()
    {
        using (var input = new MemoryStream())
        {
            using (var stdin = Console.OpenStandardInput()) stdin.CopyTo(input);
            byte[] hidden = ProtectedData.Protect(input.ToArray(), Entropy, DataProtectionScope.CurrentUser);
            File.WriteAllBytes(AuthFile(), hidden);
        }
    }

    private static void Unprotect()
    {
        string path = AuthFile();
        if (!File.Exists(path)) Environment.Exit(1);
        byte[] plain = ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser);
        using (var stdout = Console.OpenStandardOutput()) stdout.Write(plain, 0, plain.Length);
    }

    private static void Run()
    {
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string node = Path.Combine(root, "node.exe");
        string server = Path.Combine(root, "desktop", "server.mjs");
        if (!File.Exists(node) || !File.Exists(server)) { Show("فایل‌های برنامه کامل نصب نشده‌اند."); return; }
        var start = new ProcessStartInfo(node, "\"" + server + "\"")
        {
            WorkingDirectory = root,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        start.EnvironmentVariables["PORT"] = "4173";
        start.EnvironmentVariables["NODE_ENV"] = "production";
        start.EnvironmentVariables["LONGTAIL_DESKTOP"] = "1";
        using (var process = Process.Start(start))
        {
            if (!WaitReady()) { Show("برنامه به موقع آماده نشد."); if (process != null && !process.HasExited) process.Kill(); return; }
            string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe");
            if (!File.Exists(edge)) edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe");
            if (!File.Exists(edge)) { Show("برای پنجرهٔ برنامه، Microsoft Edge باید نصب باشد."); if (!process.HasExited) process.Kill(); return; }
            using (var window = Process.Start(edge, "--app=\"http://127.0.0.1:4173/\"")) window.WaitForExit();
            if (process != null && !process.HasExited) process.Kill();
        }
    }

    private static bool WaitReady()
    {
        for (int i = 0; i < 40; i++)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:4173/");
                request.Timeout = 500;
                using (var response = (HttpWebResponse)request.GetResponse())
                    if (response.StatusCode == HttpStatusCode.OK) return true;
            }
            catch (WebException) { }
            System.Threading.Thread.Sleep(250);
        }
        return false;
    }

    private static void Show(string message)
    {
        MessageBox.Show(message, Title, MessageBoxButtons.OK, MessageBoxIcon.Information,
            MessageBoxDefaultButton.Button1, MessageBoxOptions.RightAlign | MessageBoxOptions.RtlReading);
    }
}
