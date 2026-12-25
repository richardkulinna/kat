"""Shared overlay metrics and native dialog focus restoration."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    assert '</head>' in header
    shell='<style id="surface107">'+(root/'polish107.css').read_text()+'</style>'
    shell+='<script>'+(root/'polish107.js').read_text()+'</script>'
    return header.replace('</head>',shell+'</head>',1),bundle
