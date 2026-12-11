"""Apply the app icon preference to the pinned Windows host's real app windows."""

from pathlib import Path


ROOT = Path(__file__).parent
AREAS = ('code', 'data', 'design', 'documents', 'kulinna-toolkit', 'motion', 'pdf',
         'present', 'rechnungen', 'references', 'write')


def assets():
    root = ROOT.parent / 'app-icons' / 'windows'
    result = {}
    for variant in ('glass', 'symbols', 'symbols-dark'):
        for area in AREAS:
            path = root / variant / f'{area}.ico'
            data = path.read_bytes()
            if data[:4] != b'\x00\x00\x01\x00':
                raise ValueError(f'{path} is not a Windows icon.')
            result[f'Icons/AppStyles/{variant}/{area}.ico'] = data
    return result


def apply(source):
    target = source / 'Kulinna.Toolkit.Host' / 'SuiteWindow.cs'
    text = target.read_text(encoding='utf-8')
    changes = [
        ('''private static string IconPath(string area) => Path.Combine(AppDomain.CurrentDomain.BaseDirectory,
\t\t"Icons", TaskbarIdentity.IconStem(area) + ".ico");''',
         'private static string IconPath(string area) => AppIconPreference.Resolve(area);'),
        ('''if (text == "kulinna.default-apps")''', '''if (text == "kulinna.app-icon-style")
\t\t\t{
\t\t\t\tif (AppIconPreference.Set(Field("style")))
\t\t\t\t\tforeach (var window in Windows()) window.ApplyTaskbarWorkspace(window.taskbarWorkspace, initial: true);
\t\t\t\treturn;
\t\t\t}
\t\t\tif (text == "kulinna.default-apps")'''),
    ]
    for old, new in changes:
        if text.count(old) != 1:
            raise ValueError(f'Native app icons expected one match for {old[:100]!r}')
        text = text.replace(old, new)
    target.write_text(text, encoding='utf-8', newline='\n')
