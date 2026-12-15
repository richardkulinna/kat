"""Always pack the sandbox AFTER every control has been added to the main app."""
from pathlib import Path
import runpy
import re


def apply(header, bundle):
    header, count = re.subn(r'<script id="kt-pristine" type="application/octet-stream">[^<]+</script>', "", header)
    if count != 1:
        raise ValueError("Missing or duplicate tour snapshot")
    pack = runpy.run_path(str(Path(__file__).with_name("patch-v068-tour.py")))["apply"]
    header, _ = pack(header.replace("<style data-kt-base", "<style"), "")
    return header, bundle
