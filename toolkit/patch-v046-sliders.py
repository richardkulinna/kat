"""Apply the shared appearance to native editor ranges."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    styles = (ROOT / 'toolkit-v046-sliders.css').read_text(encoding='utf-8')
    script = (ROOT / 'toolkit-v046-sliders.js').read_text(encoding='utf-8')
    return header.replace('</head>', '\n<style>\n' + styles + '</style>\n</head>', 1), bundle + '\n' + script
