"""One radius and spacing source for historical editor styles and the shell."""
from pathlib import Path
import re

def apply(header,bundle):
    root=Path(__file__).parent
    boot=(root/'viewport-102.js').read_text()
    css=(root/'metrics-102.css').read_text()
    if '<head>' not in header or '</head>' not in header:
        raise ValueError('Missing document head')
    # Old units were capped for individual components. Keep local constraints
    # only on control sizes, never on the design unit or the corner radius.
    def migrate(s):
        for size in ('clamp(4px,.6vmin,6px)','clamp(4px,.6vmin,7px)',
                     'clamp(5px,.6vmin,8px)','max(.375rem,.6vmin)',
                     'max(5px,.6vmin)','min(.6vmin, 6px)'):
            s=s.replace(size,'var(--x)')
        s=s.replace('7.2vmin','calc(5 * var(--x))')
        s=s.replace('2.4vmin','calc(3 * var(--x))').replace('1.2vmin','calc(2 * var(--x))')
        s=re.sub(r'(?<![.0-9])0?\.6vmin\b','var(--x)',s)
        s=re.sub(r'(border-radius:\s*)calc\([23] \* var\(--(?:x98s?|prefs-x|u98|x101|inv-gap101)\)\)',r'\1var(--x)',s)
        s=s.replace('--r98:calc(2 * var(--x98))','--r98:var(--x)')
        s=s.replace('2.5 * var(--x98)','1.5 * var(--x98)').replace('4 * var(--x98)','3 * var(--x98)').replace('6 * var(--x98)','5 * var(--x98)')
        return s
    header=migrate(header).replace('<head>','<head>\n<script>'+boot+'</script>',1)
    return header.replace('</head>','<style id="metrics102">'+css+'</style></head>',1),migrate(bundle)
