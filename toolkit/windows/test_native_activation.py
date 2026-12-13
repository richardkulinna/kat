"""Exercise the same registration transaction used by signed Windows Setup."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

DOTNET = os.environ.get('DOTNET_EXE') or shutil.which("dotnet")


@unittest.skipUnless(DOTNET, "Set DOTNET_EXE to the dotnet SDK executable")
class NativeActivation(unittest.TestCase):
    def test_registration_rollback(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            major = int(subprocess.check_output([DOTNET, "--version"], cwd=root, text=True).split('.')[0])
            (root / "Test.csproj").write_text(f"""
<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup>
  <TargetFramework>net{major}.0</TargetFramework>
  <OutputType>Exe</OutputType><NuGetAudit>false</NuGetAudit>
</PropertyGroup></Project>
""")
            shutil.copyfile(Path(__file__).with_name("NativeActivation.cs"), root / "NativeActivation.cs")
            (root / "Program.cs").write_text("""
using System;
using Kulinna.Toolkit.Setup;
foreach (string failure in new[] {"none","register","start"})
{
    string active = "old";
    int restores = 0;
    bool started = false;
    try
    {
        NativeActivation.Commit(
            () => { active="new"; if(failure=="register") throw new InvalidOperationException(); },
            () => { if(failure=="start") throw new InvalidOperationException(); started=true; },
            () => { active="old"; restores++; });
        if(failure != "none" || !started || active != "new" || restores != 0) return 1;
    }
    catch (InvalidOperationException)
    {
        if(failure=="none" || started || active != "old" || restores != 1) return 2;
    }
}
return 0;
""")
            subprocess.run([DOTNET, "run", "--project", "Test.csproj"], cwd=root, check=True, timeout=60)
