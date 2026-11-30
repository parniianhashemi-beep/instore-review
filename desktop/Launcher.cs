using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Windows.Forms;

internal static class Launcher
{
    private const string Title = "Longtail Workspace";

    [STAThread]
    private static void Main()
    {
        try
        {
            string root = AppDomain.CurrentDomain.BaseDirectory;
            string node = Path.Combine(root, "node.exe");
            if (!File.Exists(node)) node = "node.exe";
            string server = Path.Combine(root, "app", "desktop", "server.mjs");
            if (!File.Exists(server)) server = Path.Combine(root, "desktop", "server.mjs");
            var start = new ProcessStartInfo(node, "\"" + server + "\"")
            {
                WorkingDirectory = Directory.GetParent(server).Parent.FullName,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            start.EnvironmentVariables["PORT"] = "4173";
            start.EnvironmentVariables["LONGTAIL_DESKTOP"] = "1";
            using (var process = Process.Start(start))
            {
                WaitReady();
                string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe");
                if (!File.Exists(edge))
                    edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe");
                if (!File.Exists(edge))
                {
                    Show("برای پنجرهٔ برنامه، Microsoft Edge باید نصب باشد.");
                    return;
                }
                var window = Process.Start(edge, "--app=\"http://127.0.0.1:4173/\"");
                window.WaitForExit();
                if (!process.HasExited) process.Kill();
            }
        }
        catch (Exception)
        {
            Show("برنامه باز نشد. Node و فایل‌های برنامه را کنار نصب‌کننده بررسی کنید.");
        }
    }

    private static void WaitReady()
    {
        for (int i = 0; i < 40; i++)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:4173/");
                request.Timeout = 500;
                using (var response = (HttpWebResponse)request.GetResponse())
                    if (response.StatusCode == HttpStatusCode.OK) return;
            }
            catch (WebException) { }
            System.Threading.Thread.Sleep(250);
        }
    }

    private static void Show(string message)
    {
        MessageBox.Show(message, Title, MessageBoxButtons.OK, MessageBoxIcon.Information,
            MessageBoxDefaultButton.Button1, MessageBoxOptions.RightAlign | MessageBoxOptions.RtlReading);
    }
}
