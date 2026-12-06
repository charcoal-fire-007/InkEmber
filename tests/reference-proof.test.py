import runpy
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw


helpers = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'tools/reference-diff.py'))


def scene(offset=0, dpr=1, show_button=True):
    im = Image.new('RGB', (450*dpr, 300*dpr), 'white')
    if show_button:
        rect = ((60+offset)*dpr, 60*dpr, (160+offset)*dpr, 110*dpr)
        ImageDraw.Draw(im).rectangle(rect, fill='#247864')
    return im


class ReferenceProof(unittest.TestCase):
    def test_noise_does_not_trigger_an_edit(self):
        for dpr in (1, 2, 3):
            for offset in (0, 1, 2, 3):
                with self.subTest(offset=offset, dpr=dpr):
                    report, _ = helpers['compare'](scene(dpr=dpr), scene(offset, dpr), dpr)
                    self.assertEqual(report['regionsPx'], [])

    def test_flags_local_issues_in_physical_coordinates(self):
        for candidate in (scene(26, 2), scene(dpr=2, show_button=False)):
            report, overlay = helpers['compare'](scene(dpr=2), candidate, 2)
            self.assertEqual(overlay.size, candidate.size)
            self.assertEqual(report['result'], 'review')
            self.assertTrue(any(x <= 130 < right and y <= 142 < bottom
                                for x,y,right,bottom in report['regionsPx']))

    def test_wrong_viewport_is_not_scaled_into_a_match(self):
        with self.assertRaises(ValueError):
            helpers['compare'](scene(), scene(dpr=2), 1)

    def test_transparent_reference_uses_white_page_backdrop(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'ref.png'
            Image.new('RGBA', (20, 20), (0, 0, 0, 0)).save(path)
            self.assertEqual(helpers['load'](path).getpixel((0,0)), (255,255,255))


if __name__ == '__main__':
    unittest.main()
