"""Allow the public sample editor to hand over one user-selected document."""
from pathlib import Path


def apply(header, bundle):
    marker = 'installToolkitOverviewScenes();'
    if bundle.count(marker) != 1:
        raise ValueError("Expected one website preview startup marker")
    continuation = Path(__file__).with_name("toolkit-v053-preview-continuation.js").read_text(encoding="utf-8")
    bundle = bundle.replace(marker, marker + "\n" + continuation +
        "\nvoid toolkitLaunchView.then(toolkitContinueWebsitePreview);\n", 1)
    return header, bundle
