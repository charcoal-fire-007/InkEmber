"""Compare equal viewports. Report *candidates*, never infer a source edit from pixels."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps


def load(path):
    with Image.open(path) as raw:
        if raw.format not in ('PNG', 'JPEG', 'WEBP') or raw.width * raw.height > 16_000_000:
            raise ValueError('Use a PNG, JPEG or WebP viewport screenshot of at most 16 megapixels.')
        picture = ImageOps.exif_transpose(raw).convert('RGBA')
        paper = Image.new('RGB', picture.size, 'white')
        paper.paste(picture, mask=picture.getchannel('A'))
        return paper


def outside_neighborhood(a, b):
    # Difference that cannot be explained by a nearby pixel of the other image.
    lo, hi = b.filter(ImageFilter.MinFilter(3)), b.filter(ImageFilter.MaxFilter(3))
    return ImageChops.lighter(ImageChops.subtract(lo, a), ImageChops.subtract(a, hi))


def compare(reference, actual, dpr):
    if reference.size != actual.size:
        raise ValueError('Different screenshot dimensions: align viewport, crop and DPR first; do not stretch.')
    w, h = reference.size
    # One working pixel spans ~3 CSS pixels. A 3x3 neighborhood absorbs minor offsets.
    step = 3 * dpr
    size = ((w + step - 1) // step, (h + step - 1) // step)
    a, b = (im.resize(size, Image.Resampling.BOX) for im in (reference, actual))
    rgb = ImageChops.lighter(outside_neighborhood(a, b), outside_neighborhood(b, a))
    r, g, blue = rgb.split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), blue).point(lambda x: 255 if x >= 30 else 0)
    # Evaluate occupied local tiles rather than letting a mostly white page hide a missing control.
    tile, hot = 8, set()
    for y in range(0, mask.height, tile):
        for x in range(0, mask.width, tile):
            crop = mask.crop((x, y, min(x + tile, mask.width), min(y + tile, mask.height)))
            if crop.histogram()[255] >= max(5, crop.width * crop.height * .06):
                hot.add((x // tile, y // tile))
    regions = []
    while hot:
        group = [hot.pop()]
        for x, y in group:
            for neighbor in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
                if neighbor in hot:
                    hot.remove(neighbor)
                    group.append(neighbor)
        xs, ys = zip(*group)
        bounds = (min(xs)*tile*step, min(ys)*tile*step,
                  min(w,(max(xs)+1)*tile*step), min(h,(max(ys)+1)*tile*step))
        regions.append((len(group), bounds))
    regions.sort(key=lambda pair: (-pair[0], pair[1]))
    overlay = Image.blend(reference, actual, .5)
    draw = ImageDraw.Draw(overlay)
    for _, (x, y, right, bottom) in regions:
        draw.rectangle((x, y, right-1, bottom-1), outline='#e03154', width=2*dpr)
    return {'result': 'review' if regions else 'no-material-difference', 'sizePx': [w, h],
            'dpr': dpr, 'regionsPx': [box for _, box in regions], 'unit': 'physical-px, xyxy (end exclusive)'}, overlay


if __name__ == '__main__':
    try:
        mode, source, *args = sys.argv[1:]
        ref = load(source)
        if mode == 'size':
            result = list(ref.size)
        elif mode == 'diff':
            actual, folder, scale = args
            dpr = int(scale)
            if dpr not in (1, 2, 3):
                raise ValueError('DPR must be 1, 2 or 3')
            result, overlay = compare(ref, load(actual), dpr)
            overlay.save(Path(folder) / 'overlay.png')
        else:
            raise ValueError('Unknown mode')
        print(json.dumps(result))
    except (OSError, ValueError, Image.DecompressionBombError) as exc:
        sys.exit(str(exc))
