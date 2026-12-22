using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;

static class ZoodAI {
 [STAThread] static int Main(string[] args) {
  try {
   string node=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"nodejs","node.exe");
   if(!File.Exists(node)) throw new Exception("Install Node.js 22 or later in Program Files to run ZoodAI.");
   string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ZoodAI");
   Directory.CreateDirectory(root);
   string folder=Path.Combine(root,"client-BUILDID");
   if(!Directory.Exists(folder)){
    string staging=Path.Combine(root,"client-"+Guid.NewGuid().ToString("N"));
    Directory.CreateDirectory(staging);
    using(Stream source=Assembly.GetExecutingAssembly().GetManifestResourceStream("bundle"))
    using(var zip=new ZipArchive(source,ZipArchiveMode.Read)){
     zip.ExtractToDirectory(staging);
    }
    Directory.Move(staging,folder);
   }
#if TERMINAL
   var psi=new ProcessStartInfo(node,"--experimental-sqlite --no-warnings cli.cjs");
   psi.EnvironmentVariables["ZOODAI_ARGS"]=new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(args);
   Console.CancelKeyPress += delegate(object s,ConsoleCancelEventArgs e){e.Cancel=true;};
   psi.CreateNoWindow=false;
#else
   var psi=new ProcessStartInfo(Path.Combine(folder,"ZoodAI.Desktop.exe"));
   psi.CreateNoWindow=true;
#endif
   psi.WorkingDirectory=folder;
   psi.UseShellExecute=false;
   psi.EnvironmentVariables.Remove("NODE_OPTIONS");
   psi.EnvironmentVariables.Remove("NODE_PATH");
   var proc=Process.Start(psi);
#if TERMINAL
   proc.WaitForExit();
   return proc.ExitCode;
#else
   if(proc.WaitForExit(1800)&&proc.ExitCode!=0)throw new Exception("Unable to start the local ZoodAI service.");
   return 0;
#endif
  }catch(Exception e){
#if TERMINAL
   Console.Error.WriteLine(e.Message);
#else
   MessageBox.Show(e.Message,"ZoodAI",MessageBoxButtons.OK,MessageBoxIcon.Error);
#endif
   return 1;
  }
 }
}
