using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.VisualBasic;

internal static class Launcher
{
    private const string Title = "Longtail Workspace";

    [STAThread]
    private static void Main()
    {
        string settings = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Personal Work Hub", "settings", "host.txt");
        try
        {
            bool configure = Array.IndexOf(Environment.GetCommandLineArgs(), "--configure") >= 0;
            string address = File.Exists(settings) ? File.ReadAllText(settings).Trim() : "";
            if (configure || address.Length == 0)
            {
                address = Interaction.InputBox("آدرس HTTPS برنامه روی VPN شرکت را وارد کنید.", Title, address).Trim();
                if (address.Length == 0) return;
                ParseHost(address);
                Directory.CreateDirectory(Path.GetDirectoryName(settings));
                File.WriteAllText(settings, address);
                if (configure) return;
            }

            Uri host = ParseHost(address);
            Version installed = Assembly.GetExecutingAssembly().GetName().Version;
            var request = (HttpWebRequest)WebRequest.Create(new Uri(host, "/desktop-release"));
            request.AllowAutoRedirect = false;
            request.Timeout = 7000;
            request.ReadWriteTimeout = 7000;
            request.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
            Dictionary<string, object> release;
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream()))
            {
                if (response.StatusCode != HttpStatusCode.OK) throw new InvalidDataException();
                char[] buffer = new char[4097];
                int length = reader.ReadBlock(buffer, 0, buffer.Length);
                if (length == buffer.Length) throw new InvalidDataException();
                release = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(new string(buffer, 0, length));
            }

            Version published;
            if (!Version.TryParse(Convert.ToString(release["version"]) + ".0", out published))
                throw new InvalidDataException();
            if (published > installed)
            {
                object rawUrl;
                string download = release.TryGetValue("downloadUrl", out rawUrl) ? rawUrl as string : null;
                if (download == null || !Regex.IsMatch(download, @"\Ahttps://drive\.google\.com/file/d/[A-Za-z0-9_-]{10,200}/view\z"))
                {
                    Show("نسخهٔ " + published.ToString(3) + " لازم است. فایل نصب هنوز در دسترس نیست.");
                    return;
                }
                if (MessageBox.Show("نسخهٔ " + published.ToString(3) + " آماده است. صفحهٔ دانلود در Google Drive باز شود؟",
                    Title, MessageBoxButtons.YesNo, MessageBoxIcon.Information,
                    MessageBoxDefaultButton.Button1, MessageBoxOptions.RightAlign | MessageBoxOptions.RtlReading) == DialogResult.Yes)
                    Process.Start(download);
                return;
            }
            if (published < installed)
            {
                Show("نسخهٔ میزبان قدیمی‌تر است. پس از به‌روزرسانی میزبان دوباره تلاش کنید.");
                return;
            }

            string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                "Microsoft", "Edge", "Application", "msedge.exe");
            if (!File.Exists(edge))
                edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    "Microsoft", "Edge", "Application", "msedge.exe");
            if (!File.Exists(edge))
            {
                Show("برای باز کردن پنجرهٔ برنامه، Microsoft Edge باید نصب باشد.");
                return;
            }
            Process.Start(edge, "--app=\"" + host.AbsoluteUri + "\"");
        }
        catch (ArgumentException)
        {
            Show("آدرس باید با https:// شروع شود و فقط نام میزبان و در صورت نیاز پورت را داشته باشد.");
        }
        catch (Exception)
        {
            Show("اتصال امن به میزبان یا بررسی نسخه انجام نشد. VPN شرکت و دسترسی به میزبان را بررسی کنید.");
        }
    }

    private static Uri ParseHost(string value)
    {
        Uri host;
        if (!Uri.TryCreate(value, UriKind.Absolute, out host) || host.Scheme != Uri.UriSchemeHttps ||
            host.HostNameType != UriHostNameType.Dns || host.AbsolutePath != "/" ||
            host.UserInfo.Length != 0 || host.Query.Length != 0 || host.Fragment.Length != 0)
            throw new ArgumentException();
        return host;
    }

    private static void Show(string message)
    {
        MessageBox.Show(message, Title, MessageBoxButtons.OK, MessageBoxIcon.Information,
            MessageBoxDefaultButton.Button1, MessageBoxOptions.RightAlign | MessageBoxOptions.RtlReading);
    }
}
