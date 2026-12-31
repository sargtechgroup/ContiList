using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace ContiListAdminDesktop
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string configPath = Path.Combine(exeDir, "admin-url.txt");
            string targetUrl = "http://localhost:3001/admin";

            if (File.Exists(configPath))
            {
                string custom = File.ReadAllText(configPath).Trim();
                if (!string.IsNullOrEmpty(custom)) targetUrl = custom;
            }

            // If running locally and backend isn't up yet, auto-start node server/index.js hidden
            if (targetUrl.StartsWith("http://localhost:3001", StringComparison.OrdinalIgnoreCase) && !IsPortOpen("127.0.0.1", 3001))
            {
                DirectoryInfo parentDir = Directory.GetParent(exeDir.TrimEnd('\\'));
                string projectRoot = parentDir != null ? parentDir.FullName : exeDir;
                string serverScript = Path.Combine(projectRoot, "server", "index.js");
                if (File.Exists(serverScript))
                {
                    try
                    {
                        var nodePsi = new ProcessStartInfo
                        {
                            FileName = "node",
                            Arguments = "\"" + serverScript + "\"",
                            WorkingDirectory = projectRoot,
                            UseShellExecute = false,
                            CreateNoWindow = true,
                            WindowStyle = ProcessWindowStyle.Hidden
                        };
                        Process.Start(nodePsi);

                        for (int i = 0; i < 20; i++)
                        {
                            Thread.Sleep(250);
                            if (IsPortOpen("127.0.0.1", 3001)) break;
                        }
                    }
                    catch
                    {
                        // Ignore and let browser attempt connection
                    }
                }
            }

            string profileDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "ContiListAdminApp"
            );
            Directory.CreateDirectory(profileDir);

            string[] browserCandidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
            };

            string browserExe = null;
            foreach (string candidate in browserCandidates)
            {
                if (File.Exists(candidate))
                {
                    browserExe = candidate;
                    break;
                }
            }

            if (browserExe != null)
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format("--app=\"{0}\" --start-maximized --user-data-dir=\"{1}\"", targetUrl, profileDir),
                    UseShellExecute = true
                });
            }
            else
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = targetUrl,
                    UseShellExecute = true
                });
            }
        }

        static bool IsPortOpen(string host, int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect(host, port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(200));
                    if (!success) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }
    }
}
