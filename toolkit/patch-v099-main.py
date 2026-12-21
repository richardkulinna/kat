"""Refine Toolkit, Documents and the rail without touching document content."""
from pathlib import Path


def apply(header, bundle):
    style = Path(__file__).with_name('main-099.css').read_text(encoding='utf-8')
    marker = '<label class="home-search">'
    if header.count(marker) != 1 or '</head>' not in header:
        raise ValueError('0.99 home markup changed')
    header = header.replace(marker, '<label class="home-search" for="home-filter">'
                            '<span class="caption99" aria-hidden="true">Dateien suchen</span>', 1)
    header = header.replace('id="home-filter" aria-label="Dokumente durchsuchen"',
                            'id="home-filter" aria-label="Dateien suchen"', 1)
    return header.replace('</head>', f'<style id="main99">{style}</style></head>', 1), bundle
