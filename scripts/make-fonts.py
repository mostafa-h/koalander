"""Builds the fonts of the home screen widgets. Run after editing: python3 scripts/make-fonts.py
Needs: pip install fonttools, and the Abril Fatface font: npm pack @expo-google-fonts/abril-fatface

The clock fonts place digits by position: the first four digits of a text become the staggered
clock face, so Android's own TextClock can draw it and keep it on time. A colon draws both dots.
"""
import sys
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).parent.parent
OUT = ROOT / 'modules/home-widgets/android/src/main/res/font'
GOOGLE = ROOT / 'node_modules/@expo-google-fonts'
DIGITS = range(10)
# The face is WIDTH x 1000 units. Centers of the four digits, and of the dots, measured from its top left.
WIDTH = 740
# Every digit moves on by a quarter of the face. Without a width of its own, Android could not tell that a text is too wide.
STEP = WIDTH // 4
HEIGHT = 340
CENTERS = [(292, 178), (560, 415), (163, 568), (468, 822)]
DOTS, DOT_RADIUS = [(376, 420), (376, 580)], 43
OFL = 'This Font Software is licensed under the SIL Open Font License, Version 1.1. https://openfontlicense.org'


def codes(digit):
    """Latin, Arabic and Persian digits: phones choose by region, the font decides the look."""
    return [0x30 + digit, 0x660 + digit, 0x6F0 + digit]


def draw(glyphs, name, transform):
    outline = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(outline)
    pen = TTGlyphPen(None)
    outline.replay(TransformPen(pen, transform))
    return pen.glyph()


def bounds(glyphs, name):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    return pen.bounds


def dots():
    pen, k = TTGlyphPen(None), DOT_RADIUS * 0.4142
    for x, top in DOTS:
        y, r = 1000 - top, DOT_RADIUS
        pen.qCurveTo((x + r, y - k), (x + k, y - r), (x - k, y - r), (x - r, y - k), (x - r, y + k), (x - k, y + r), (x + k, y + r), (x + r, y + k), None)
        pen.closePath()
    return pen.glyph()


def save(name, family, glyphs, widths, cmap, upem, ascent, descent, source, features=None):
    builder = FontBuilder(upem, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({g: (widths[g], builder.font['glyf'][g].xMin if builder.font['glyf'][g].numberOfContours else 0) for g in glyphs})
    builder.setupHorizontalHeader(ascent=ascent, descent=-descent)
    builder.setupOS2(sTypoAscender=ascent, sTypoDescender=-descent, sTypoLineGap=0, usWinAscent=ascent, usWinDescent=descent, fsSelection=0x40)
    builder.setupNameTable({'copyright': source['name'].getDebugName(0), 'familyName': family, 'styleName': 'Regular', 'licenseDescription': OFL})
    builder.setupPost()
    if features:
        addOpenTypeFeaturesFromString(builder.font, features)
    builder.save(OUT / name)


def clock(name, family, path, first_code, scale_by, stretch):
    source = TTFont(path)
    glyphs, cmap = source.getGlyphSet(), source.getBestCmap()
    x0, y0, x1, y1 = bounds(glyphs, cmap[first_code + scale_by])
    scale = HEIGHT / (y1 - y0)
    middle = (y0 + y1) / 2
    out, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {0x3A: 'dots', ord('x'): 'x'}
    for place, (x, top) in enumerate(CENTERS, 1):
        for digit in DIGITS:
            original = cmap[first_code + digit]
            left, _, right, _ = bounds(glyphs, original)
            glyph = f'd{digit}.p{place}'
            out[glyph] = draw(glyphs, original, (scale * stretch, 0, 0, scale, x - (place - 1) * STEP - scale * stretch * (left + right) / 2, 1000 - top - scale * middle))
            widths[glyph] = STEP
    for digit in DIGITS:
        out[f'd{digit}'] = draw(glyphs, cmap[first_code + digit], (scale, 0, 0, scale, 0, 0))
        widths[f'd{digit}'] = 300
        mapping.update({code: f'd{digit}' for code in codes(digit)})
    out['dots'], widths['dots'] = dots(), WIDTH
    # Android fits a text by trying line breaks, so the widget writes the dots as "xxxx": built like four
    # digits, they always end up at the same size.
    for place in (1, 2, 3, 4):
        out[f'x.p{place}'], widths[f'x.p{place}'] = dots() if place == 1 else TTGlyphPen(None).glyph(), STEP
    out['x'], widths['x'] = TTGlyphPen(None).glyph(), STEP
    names = [f'd{digit}' for digit in DIGITS] + ['x']
    group = lambda place: '[' + ' '.join(f'{n}.p{place}' if place else n for n in names) + ']'
    rules = '\n'.join([f"  sub {group(p - 1)} {group(0)}' by {group(p)};" for p in (4, 3, 2)] + [f"  sub {group(0)}' by {group(1)};"])
    save(name, family, out, widths, mapping, 1000, 1000, 0, source, f'feature ccmp {{\n{rules}\n}} ccmp;')


def dial():
    source = TTFont(GOOGLE / 'inter/700Bold/Inter_700Bold.ttf')
    glyphs, cmap = source.getGlyphSet(), source.getBestCmap()
    zero = {lookup: mapping for table in source['GSUB'].table.FeatureList.FeatureRecord if table.FeatureTag == 'zero' for lookup in table.Feature.LookupListIndex for mapping in [source['GSUB'].table.LookupList.Lookup[lookup].SubTable[0]]}
    slashed = next(getattr(m, 'ExtSubTable', m).mapping[cmap[0x30]] for m in zero.values())
    out, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {}
    for digit in DIGITS:
        original = slashed if digit == 0 else cmap[0x30 + digit]
        out[f'd{digit}'] = draw(glyphs, original, (1, 0, 0, 1, 0, 0))
        widths[f'd{digit}'] = glyphs[original].width
        mapping[0x30 + digit] = f'd{digit}'
    head = source['hhea']
    save('dial_latin.ttf', 'Koalander Dial', out, widths, mapping, source['head'].unitsPerEm, head.ascent, -head.descent, source)


if __name__ == '__main__':
    clock('clock_latin.ttf', 'Koalander Clock', sys.argv[1], 0x30, 0, 1.1)
    clock('clock_persian.ttf', 'Koalander Clock Persian', GOOGLE / 'vazirmatn/900Black/Vazirmatn_900Black.ttf', 0x6F0, 1, 1)
    dial()
