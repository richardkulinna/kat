"""Offline Windows host transfer regression. Uses the recovered Host source before or after 0.116.

Run python test_resume116.py /path/to/host48 --dotnet /path/to/dotnet
with .NET SDK 10. Only the transfer and test classes are compiled, no application package.
"""
from pathlib import Path
import runpy,subprocess,tempfile,shutil,argparse
def main():
    here=Path(__file__).parent.resolve()
    parser=argparse.ArgumentParser()
    parser.add_argument("host",type=Path)
    parser.add_argument("--dotnet",default="dotnet")
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as work:
        root=Path(work)
        host=root/"Kulinna.Toolkit.Host";host.mkdir()
        for part in ("SuiteWindow","DesktopUpdates","UpdateService","WindowsAttachment"):
            shutil.copyfile(args.host/"Kulinna.Toolkit.Host"/(part+".cs"),host/(part+".cs"))
        if 'Receive116(' not in (host/"UpdateService.cs").read_text():
            runpy.run_path(str(here/"update-integration.py"))["integrate116"](root)
        for part in ("SuiteWindow","DesktopUpdates"):
            (host/(part+".cs")).unlink()
        for part in ("Resume116","ComponentUpdates","NativeTrust","Resume116.fixture"):
            shutil.copyfile(here/(part+".cs"),root/(part+".cs"))
        dotnet=Path(shutil.which(args.dotnet) or args.dotnet).resolve()
        sdk=dotnet.parent
        compiler=next(sdk.glob("sdk/10.*/Roslyn/bincore/csc.dll"))
        references=next(sdk.glob("packs/Microsoft.NETCore.App.Ref/10.*/ref/net10.0"))
        probe=root/"Probe.dll"
        subprocess.run([str(dotnet),"exec",str(compiler),"-nologo","-warn:0","-target:exe","-out:"+str(probe),
            *("-reference:"+str(ref) for ref in references.glob("*.dll")),
            *(str(path) for path in root.rglob("*.cs"))],cwd=root,check=True)
        (root/"Probe.runtimeconfig.json").write_text('{"runtimeOptions":{"tfm":"net10.0","framework":{"name":"Microsoft.NETCore.App","version":"10.0.0"}}}')
        subprocess.run([str(dotnet),str(probe)],cwd=root,check=True)

if __name__=="__main__":
    main()
