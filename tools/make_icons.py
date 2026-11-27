"""Draws the Start Tab icon and saves it in icons/ (16, 32, 48, 128 px).

A dark rounded tile with four category cards; one of them glows amber.
Run from the project folder:  python tools/make_icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'icons'
BIG = 1024  # draw large, then shrink, for smooth edges

BG_TOP, BG_BOTTOM = (44, 40, 35), (18, 17, 15)
EDGE = (255, 255, 255, 38)
CARD = (70, 64, 56)
AMBER = (240, 179, 87)


def rounded(size, box, radius, fill):
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(box, radius, fill=fill)
    return layer


def draw(pad):
    """pad: empty margin around the tile, as a fraction of the image."""
    img = Image.new('RGBA', (BIG, BIG), (0, 0, 0, 0))
    p = int(BIG * pad)
    tile = (p, p, BIG - p, BIG - p)
    side = BIG - 2 * p
    radius = int(side * 0.24)

    # tile with a vertical gradient
    grad = Image.new('RGBA', (BIG, BIG))
    for y in range(BIG):
        t = y / BIG
        c = tuple(int(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t) for i in range(3))
        ImageDraw.Draw(grad).line([(0, y), (BIG, y)], fill=c + (255,))
    mask = Image.new('L', (BIG, BIG), 0)
    ImageDraw.Draw(mask).rounded_rectangle(tile, radius, fill=255)
    img.paste(grad, (0, 0), mask)

    # thin light rim
    ring = Image.new('RGBA', (BIG, BIG), (0, 0, 0, 0))
    ImageDraw.Draw(ring).rounded_rectangle(tile, radius, outline=EDGE, width=max(6, side // 80))
    img = Image.alpha_composite(img, ring)

    # 2 x 2 cards
    gap = side * 0.07
    inner = side * 0.62
    cs = (inner - gap) / 2
    x0 = p + (side - inner) / 2
    y0 = p + (side - inner) / 2
    cr = int(cs * 0.28)
    for row in range(2):
        for col in range(2):
            x = x0 + col * (cs + gap)
            y = y0 + row * (cs + gap)
            box = (int(x), int(y), int(x + cs), int(y + cs))
            if (row, col) == (0, 0):
                glow = rounded(BIG, box, cr, AMBER + (150,)).filter(ImageFilter.GaussianBlur(side * 0.05))
                img = Image.alpha_composite(img, glow)
                img = Image.alpha_composite(img, rounded(BIG, box, cr, AMBER + (255,)))
            else:
                img = Image.alpha_composite(img, rounded(BIG, box, cr, CARD + (255,)))
    return img


def main():
    OUT.mkdir(exist_ok=True)
    # store icon: 96 px of art inside 128 px, as the Chrome Web Store asks
    draw(16 / 128).resize((128, 128), Image.LANCZOS).save(OUT / 'icon-128.png')
    # small icons use the whole canvas so they stay readable
    full = draw(0.02)
    for s in (16, 32, 48):
        full.resize((s, s), Image.LANCZOS).save(OUT / f'icon-{s}.png')
    print('icons saved in', OUT)


if __name__ == '__main__':
    main()
