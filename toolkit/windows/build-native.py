#!/usr/bin/env python3
"""Rebuild the published Kulinna Windows host and Setup with the Toolkit v8 bridge."""

import argparse
import gzip
import json
from io import BytesIO
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

from authenticode import configured_signer, signing_arguments
from package import (
    BASE_HOST_SHA256, BASE_SETUP_SHA256, HOST_NAME, PeImage, ZIP_RESOURCE_ROW,
    load_file_icons, rebuild_portable, sha, write_assets,
)

HERE = Path(__file__).resolve().parent
SDK = "8.0.419"
ZIG_VERSION = "0.15.2"
EXPLORER_ICON_HANDLER = "Kulinna.Toolkit.ExplorerIcons.dll"
DEPENDENCIES = {
    "ilspy": (
        "ilspycmd", "9.1.0.7988", "2b5058f5ccc164c33b7aabf1a5eb0cf3d3a6af6c145aaf58efd3ed891443af7c"
    ),
    "net48": (
        "microsoft.netframework.referenceassemblies.net48", "1.0.3",
        "8a7e348538e7eb91351696911689f49e3d4f63f8bab517432bbe159b8b1104a2"
    ),
}
REFERENCES = (
    "mscorlib", "System", "System.Core", "System.Configuration", "System.Drawing",
    "System.IO.Compression", "System.IO.Compression.FileSystem", "System.Net.Http",
    "System.Runtime.Serialization", "System.Security", "System.Web.Extensions", "System.Xml",
    "System.Xaml", "WindowsBase", "PresentationCore", "PresentationFramework",
)
WEBVIEW = ("Microsoft.Web.WebView2.Core", "Microsoft.Web.WebView2.Wpf")


def sdk_compiler(dotnet):
    result = subprocess.run([dotnet, "--list-sdks"], check=True, capture_output=True, text=True)
    match = re.search(rf"^{re.escape(SDK)} \[(.+)\]$", result.stdout, re.MULTILINE)
    if not match:
        raise ValueError(f"Install .NET SDK {SDK} to rebuild the Toolkit Windows host.")
    return Path(match[1]) / SDK / "Roslyn" / "bincore" / "csc.dll"


def unpack_dependency(key, cache, working):
    name, version, digest = DEPENDENCIES[key]
    filename = f"{name}.{version}.nupkg"
    path = cache / filename
    if not path.is_file():
        url = f"https://api.nuget.org/v3-flatcontainer/{name}/{version}/{filename}"
        download = working / (filename + ".part")
        subprocess.run(["curl.exe" if shutil.which("curl.exe") else "curl", "--fail", "--location",
                        "--silent", "--show-error", "--output", str(download), url], check=True)
        if sha(download.read_bytes()) != digest:
            raise ValueError(f"Checksum mismatch: {filename}")
        shutil.copyfile(download, path)
    if sha(path.read_bytes()) != digest:
        raise ValueError(f"Checksum mismatch: {filename}")
    destination = working / key
    with ZipFile(path) as archive:
        archive.extractall(destination)
    return destination


def recover(dotnet, ilspy, references, output, binary):
    subprocess.run([dotnet, str(ilspy), "-p", "-r", str(references), "-o", str(output), str(binary)], check=True)
    # These compiler-generated markers are recreated by Roslyn.
    for source in output.rglob("*.cs"):
        text = source.read_text(encoding="utf-8-sig")
        if source.name == "AssemblyInfo.cs":
            text = re.sub(r"^\[module: .*RefSafetyRules.*\]\n", "", text, flags=re.MULTILINE)
        source.write_text(text, encoding="utf-8", newline="\n")


def build(dotnet, compiler, sources, references, output, version, host=False):
    assembly = sources / "Properties" / "AssemblyInfo.cs"
    assembly.write_text(assembly.read_text(encoding="utf-8").replace("0.21.1", version), encoding="utf-8", newline="\n")
    resources = ["Kulinna.Toolkit.latex-sandbox.sh"] if host else ["Kulinna.Portable.zip", "Kulinna.ico"]
    names = REFERENCES + (("System.Windows.Forms",) + WEBVIEW if host else ())
    options = ["-nologo", "-t:winexe", "-platform:x64", "-optimize+", "-unsafe", "-deterministic",
               "-langversion:12", "-nullable:enable", "-warn:0", f"-pathmap:{sources}=/_/",
               f"-out:{output}", f"-win32icon:{sources / 'app.ico'}", f"-win32manifest:{sources / 'app.manifest'}"]
    options.extend(f"-reference:{references / (name + '.dll')}" for name in names)
    options.extend(f"-resource:{sources / resource},{resource}" for resource in resources)
    subprocess.run([dotnet, "exec", str(compiler), *options, *map(str, sorted(sources.rglob("*.cs")))], check=True)


def include_file_types(source, formats):
    """Retain the compatible legacy ProgIDs and add one icon-aware ProgID per openable format."""
    kinds = source / "Kulinna.Toolkit.Explorer" / "FileKinds.cs"
    text = kinds.read_text(encoding="utf-8")
    text = text.replace("using System.IO;", "using System.IO;\nusing System.Linq;")
    text = text.replace('internal string ProgId => "Kulinna.Toolkit." + Area + (Native ? ".Document" : ".Import");',
        '''internal string LegacyProgId => "Kulinna.Toolkit." + Area + (Native ? ".Document" : ".Import");
		internal string? Canonical { get; set; }
		internal bool PreviewOnly { get; set; }
		internal string ProgId => Canonical == null ? LegacyProgId : "Kulinna.Toolkit.File." + Canonical;''')
    text = text.replace("internal static readonly Kind[] All =", "private static readonly Kind[] Legacy =")
    rows = []
    for entry in formats:
        area, label, icon, native, extension, aliases = (entry[key] for key in (
            "workspace", "label", "icon", "native", "extension", "aliases"))
        editable = entry["opens"] is True
        extensions = " ".join("." + item for item in [extension, *aliases])
        arguments = ", ".join((json.dumps(area if editable else "home"), json.dumps(label), json.dumps("Files/" + icon),
                               "true" if native and editable else "false", json.dumps(extensions)))
        preview = ", PreviewOnly = true" if not editable else ""
        rows.append(f"\t\tnew Kind({arguments}) {{ Canonical = {json.dumps(extension)}{preview} }},")
    anchor = "\n\tinternal static Kind? Find(string path)"
    generated = "\n\tprivate static readonly Kind[] ByFileIcon = new[]\n\t{\n"
    generated += "\n".join(rows) + "\n\t};\n\n\tinternal static Kind[] All => Legacy.Concat(ByFileIcon).ToArray();\n"
    if text.count(anchor) != 1 or len(rows) == 0:
        raise ValueError("The Windows file format registry could not be generated.")
    text = text.replace(anchor, generated + anchor).replace("Kind[] all = All;", "IEnumerable<Kind> all = ByFileIcon.Concat(Legacy);")
    text = text.replace("using System.Linq;", "using System.Linq;\nusing System.Collections.Generic;")
    kinds.write_text(text, encoding="utf-8", newline="\n")


def build_explorer_icon_handler(zig, working, formats, legacy_kinds):
    command = [zig] if zig else [sys.executable, "-m", "ziglang"]
    result = subprocess.run([*command, "version"], capture_output=True, text=True)
    if result.returncode or result.stdout.strip() != ZIG_VERSION:
        raise ValueError(f"Install ziglang=={ZIG_VERSION} or specify Zig {ZIG_VERSION} with --zig.")
    paths = {}
    for entry in formats:
        icon = "Icons\\Files\\" + entry["icon"] + ".ico"
        for suffix in [entry["extension"], *entry["aliases"]]:
            paths["." + suffix] = icon
    for icon, extensions in re.findall(r'new Kind\("[^"]+", "[^"]+", "([^"]+)", native: (?:true|false), "([^"]+)"\)',
                                       legacy_kinds.read_text(encoding="utf-8")):
        for suffix in extensions.split():
            paths.setdefault(suffix, "Icons\\" + icon + ".ico")
    rows = [f'    {{L{json.dumps(suffix)}, L{json.dumps(icon)}}},' for suffix, icon in sorted(paths.items())]
    header = "static const struct { const WCHAR *suffix; const WCHAR *relative_icon; } formats[] = {\n"
    (working / "file-icon-formats.h").write_text(header + "\n".join(rows) + "\n};\n", encoding="ascii")
    output = working / EXPLORER_ICON_HANDLER
    subprocess.run([*command, "cc", "-target", "x86_64-windows-gnu", "-shared", "-Oz", "-Wall", "-Wextra",
                    "-Werror", "-Wno-dll-attribute-on-redeclaration", "-s", "-I", str(working),
                    str(HERE / "ExplorerFileIcon.c"), "-luuid", "-o", str(output)], check=True)
    return output


def include_installer_files(source, file_icons):
    install = source / "Kulinna.Toolkit.Setup" / "InstallFiles.cs"
    text = install.read_text(encoding="utf-8")
    anchor = "\n\t};\n\n\tprivate static void RemoveExplorerIconHandler"
    if text.count(anchor) != 1:
        raise ValueError("The Windows installer icon allowlist could not be generated.")
    text = text.replace(anchor, ",\n" + "\n".join("\t\t" + json.dumps(name) + "," for name in sorted([*file_icons, EXPLORER_ICON_HANDLER])) + anchor)
    install.write_text(text, encoding="utf-8", newline="\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("dist", type=Path)
    parser.add_argument("--base-setup", required=True, type=Path)
    parser.add_argument("--dotnet", default="dotnet")
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--dotnet10", help="Path to SDK 10.0.405 to ship self-contained .NET 10 WPF")
    parser.add_argument("--zig", help="Path to Zig executable (defaults to the ziglang Python module)")
    signing_arguments(parser)
    args = parser.parse_args()
    signer = configured_signer(args, parser)

    html = args.html.read_bytes()
    match = re.search(rb'<meta name="kulinna-version" content="(\d+\.\d+\.\d+)">', html[:8192])
    if not match:
        raise ValueError("The input HTML is missing a Toolkit release version.")
    version = match[1].decode("ascii")
    if not all(token in html for token in (b"chrome.webview", b"kulinna.ready", b"kulinna.focus", b"kulinna.update")):
        raise ValueError("The input HTML does not contain the native v8 bridge.")
    base_setup = args.base_setup.resolve()
    data = base_setup.read_bytes()
    if sha(data) != BASE_SETUP_SHA256:
        raise ValueError("The original Windows Setup checksum differs from the pinned release.")
    base_portable = PeImage(data).resource(ZIP_RESOURCE_ROW)
    compiler = sdk_compiler(args.dotnet)
    icon_integration = runpy.run_path(str(HERE / "app-icon-integration.py"))
    file_icons = {**load_file_icons(), **icon_integration["assets"]()}
    formats = json.loads((HERE.parent / "file-icons" / "manifest.json").read_text(encoding="utf-8"))

    with tempfile.TemporaryDirectory(prefix="kulinna-native-") as temporary:
        working = Path(temporary)
        cache = (args.cache or working).resolve()
        cache.mkdir(parents=True, exist_ok=True)
        ilspy = unpack_dependency("ilspy", cache, working) / "tools" / "net8.0" / "any" / "ilspycmd.dll"
        references = unpack_dependency("net48", cache, working) / "build" / ".NETFramework" / "v4.8"
        host_input = working / HOST_NAME
        with ZipFile(BytesIO(base_portable)) as original:
            host_input.write_bytes(original.read(HOST_NAME))
            if sha(host_input.read_bytes()) != BASE_HOST_SHA256:
                raise ValueError("The original Windows host checksum differs from the pinned release.")
            for name in WEBVIEW:
                filename = name + ".dll"
                (references / filename).write_bytes(original.read(filename))
        host_source = working / "host48"
        setup_source = working / "setup48"
        recover(args.dotnet, ilspy, references, host_source, host_input)
        recover(args.dotnet, ilspy, references, setup_source, base_setup)
        patch = (HERE / "host-v8.patch").read_text(encoding="utf-8").encode("utf-8")
        subprocess.run(["git", "-c", "core.autocrlf=false", "apply", "--unsafe-paths", "-"],
                       input=patch, cwd=working, check=True)
        runpy.run_path(str(HERE / "update-integration.py"))["apply"](host_source)
        runpy.run_path(str(HERE / "caption-integration.py"))["apply"](host_source)
        runpy.run_path(str(HERE / "paired-account-integration.py"))["apply"](host_source)
        icon_integration["apply"](host_source)
        runpy.run_path(str(HERE / "release-integration.py"))["apply"](host_source, setup_source)
        runpy.run_path(str(HERE / "hub-integration.py"))["apply"](host_source, setup_source)
        for folder in (host_source, setup_source):
            shutil.copyfile(HERE / "VersionGuard.cs", folder / "VersionGuard.cs")
            shutil.copyfile(HERE / "taskbar-icons" / "kulinna-toolkit.ico", folder / "app.ico")
        shutil.copyfile(HERE / "taskbar-icons" / "kulinna-toolkit.ico", setup_source / "Kulinna.ico")
        for source in ("DiskAutosave.cs", "AppIconPreference.cs", "TaskbarDocuments.cs", "LinkedFileMoves.cs", "ClipboardFiles.cs",
                       "ComponentUpdates.cs", "Resume116.cs", "ClosedUpdateRunner.cs", "StartupPreference.cs", "WindowSessionLayout.cs", "PairedAccountVault.cs"):
            shutil.copyfile(HERE / source, host_source / source)
        icon_handler = build_explorer_icon_handler(args.zig, working, formats,
                                                   setup_source / "Kulinna.Toolkit.Explorer" / "FileKinds.cs")
        include_file_types(host_source, formats)
        include_file_types(setup_source, formats)
        host = working / "bin" / HOST_NAME
        host.parent.mkdir()
        build(args.dotnet, compiler, host_source, references, host, version, host=True)
        if signer:
            signer.sign(host, icon_handler)
        if args.dotnet10:
            import desktop10
            # publish returns verified bytes. Release the two SDK output trees before
            # creating the portable ZIP and the second copy inside the installer.
            with tempfile.TemporaryDirectory(dir=working) as desktop:
                file_icons.update(desktop10.publish(args.dotnet10, host_source, setup_source, Path(desktop), signer))
        include_installer_files(setup_source, file_icons)
        portable = rebuild_portable(base_portable, html, version, host.read_bytes(),
                                    (HERE / "invoice.ico").read_bytes(), file_icons=file_icons,
                                    explorer_icon_handler=icon_handler.read_bytes())
        (setup_source / "Kulinna.Portable.zip").write_bytes(portable)
        setup = working / "bin" / "Kulinna-Toolkit-Setup.exe"
        build(args.dotnet, compiler, setup_source, references, setup, version)
        if signer:
            signer.sign(setup)
        write_assets(args.dist, {
            f"Kulinna-Toolkit-{version}-Setup-win-x64.exe": setup.read_bytes(),
            f"Kulinna-Toolkit-{version}-Portable-win-x64.zip": portable,
            "kulinna-ui-v8.html.gz": gzip.compress(html, compresslevel=9, mtime=0),
        })


if __name__ == "__main__":
    main()
