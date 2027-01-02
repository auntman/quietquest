"""Inspect the four suspect cutouts without modifying source files.
Run from the project root with Pillow. Report edge opacity, not approval.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'assets/insects/trail'
for species in ('phyllium', 'orchid'):
    for stage in ('egg', 'young'):
        path = root / f'{species}-{stage}.webp'
        with Image.open(path) as im:
            alpha = im.convert('RGBA').getchannel('A')
            width, height = alpha.size
            for inset in (0, 4, 12, 24):
                edge = [alpha.getpixel((x,y))
                        for x in range(inset, width-inset)
                        for y in (inset, height-inset-1)]
                edge.extend(alpha.getpixel((x,y))
                            for y in range(inset+1, height-inset-1)
                            for x in (inset, width-inset-1))
                print(path.name, inset, 'alpha>=128', sum(v>=128 for v in edge),
                      'of', len(edge), 'range', min(edge), max(edge))
