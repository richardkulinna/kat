"""Regression coverage for background-only Windows icons."""
from io import BytesIO
from pathlib import Path
import runpy
import unittest

from PIL import Image, ImageDraw


ROOT = Path(__file__).parent
integration = runpy.run_path(str(ROOT / "app-icon-integration.py"))
icons = runpy.run_path(str(ROOT / "taskbar-icons.py"))


class TaskbarIcons(unittest.TestCase):
    def test_all_packaged_styles_have_foregrounds(self):
        files = integration["assets"]()
        self.assertEqual(len(files), 56)
        icons["validate"](files)

    def test_frame_with_only_glass_background_fails(self):
        # A nonempty multiresolution ICO with transparency, rounded corners,
        # gradient and bright outline still needs a mark in its center.
        face = Image.new("RGBA", (256, 256))
        draw = ImageDraw.Draw(face)
        draw.rounded_rectangle((4, 4, 251, 251), 45, "#148aff", "#ffffff", 4)
        for y in range(45, 211):
            draw.line((8, y, 247, y), (20, 138-y//5, 255))
        stream = BytesIO()
        sizes = [(n, n) for n in (16, 20, 24, 32, 40, 48, 64, 96, 128, 256)]
        face.save(stream, format="ICO", sizes=sizes)
        with self.assertRaisesRegex(ValueError, "missing or low-contrast symbol"):
            icons["verify_mark"]("blank.ico", stream.getvalue())
