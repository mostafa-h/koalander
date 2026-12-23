"""Builds the fonts of the home screen widgets. Run after editing: python3 scripts/make-fonts.py FOLDER
Needs: pip install fonttools, and a folder with the unpacked @expo-google-fonts packages of CLOCKS (npm pack),
each named after its font. They are only needed here, so the app does not depend on them.

The clock fonts place digits by position: the first four digits of a text become the staggered
clock face, so Android's own TextClock can draw it and keep it on time. A colon draws both dots.
After one of the letters of ROWS the digits stand in a row instead, for the other clock styles.

clock_marks draws what surrounds the digits in those styles. Its texts are a letter and the time, such
as M1025 for a minute hand pointing at 25. Every text of a style has the same width, so Android gives
all its layers the same size.
"""
import sys
from math import cos, pi, sin
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.svgLib.path import parse_path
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
# Digits wider than this would touch the next one or leave the face.
WIDEST = 330
# Digits in a row, by the letter in front: width of the face, height and greatest width of a digit, the middle
# line from the top, the centers of the digits, and the center and radius of the colon. A face is always 1000 high.
ROWS = {
    'L': (2200, 600, 450, 350, (285, 765, 1435, 1915), (1100, 48)),
    'Q': (1000, 225, 168, 430, (218, 390, 610, 782), (500, 18)),
    'U': (1000, 290, 225, 430, (378, 622), None),
    'W': (1900, 470, 360, 280, (270, 650, 1250, 1630), (950, 40)),
}
# File name, font, and how much wider than the original it is drawn. Styles with uneven digits have an even set too.
CLOCKS = [
    ('aladin', 'aladin/400Regular/Aladin_400Regular.ttf', 1.15),
    ('arizonia', 'arizonia/400Regular/Arizonia_400Regular.ttf', 1),
    ('imperial', 'imperial-script/400Regular/ImperialScript_400Regular.ttf', 1),
    ('bitcount', 'bitcount/500Medium/Bitcount_500Medium.ttf', .93),
    ('latin', 'abril-fatface/400Regular/AbrilFatface_400Regular.ttf', 1.1),
]
# The app's own digits: round and heavy, with hairlines and sharp points. Each is drawn 160 high, from y 9 down to y 169.
# Outlines come first and what is cut out of them after `-`. The 6 is the 9 turned around.
OWN = {
    0: 'M85 9C127 9 160 45 160 89C160 133 127 169 85 169C43 169 10 133 10 89C10 45 43 9 85 9Z - M82 11.5C94 11.5 103 45 103 90C103 135 98 166.5 88 166.5C76 166.5 67 135 67 88C67 43 72 11.5 82 11.5Z',
    1: 'M16 37L96 9V147C96 159 102 165 114 165.5V169H28V165.5C40 165 46 159 46 147V31L17 40Z',
    2: 'M78 9C118 9 143 27 143 55C143 85 110 98 78 113C58 122 42 131 33 141C45 134 56 131 68 131C88 131 98 138 116 138C131 138 139 130 143 117H146C145 148 130 169 104 169C82 169 70 156 50 156C36 156 26 161 18 169H14C14 140 40 122 62 104C82 87 90 74 90 50C90 25 84 11.5 72 11.5C64 11.5 58 14 54 19C64 24 70 32 70 43C70 57 59 66 45 66C29 66 18 56 18 43C18 22 44 9 78 9Z',
    3: 'M74 9C112 9 136 23 136 47C136 68 116 80 88 85C122 89 147 102 147 126C147 153 116 169 72 169C36 169 12 156 12 134C12 120 23 110 38 110C53 110 64 120 64 134C64 146 57 154 46 158C53 164 62 166.5 71 166.5C87 166.5 94 152 94 127C94 102 86 87 62 87H50V84H62C82 84 87 68 87 46C87 24 82 11.5 70 11.5C62 11.5 55 13 50 18C59 22 65 30 65 40C65 53 55 62 42 62C28 62 18 53 18 40C18 21 42 9 74 9Z',
    4: 'M50 20C56 13 66 9 77 9C95 9 104 23 104 39C104 60 84 76 67 88C49 101 26 119 14 129.5H70V93L120 68V129.5H140V132.5H120V148C120 160 126 165 137 165.5V169H53V165.5C64 165 70 160 70 148V132.5H8C19 118 34 100 43 85C52 70 58 57 58 43C58 34 55 26 50 20Z',
    5: 'M28 9C52 14 100 14 128 8C131 36 114 52 84 52C62 52 44 48 31 43V87C42 76 58 70 78 70C120 70 148 88 148 118C148 150 116 169 72 169C36 169 12 156 12 134C12 120 23 110 38 110C53 110 64 120 64 134C64 146 57 154 46 158C53 164 62 166.5 71 166.5C88 166.5 95 148 95 118C95 90 88 73 70 73C54 73 42 80 32 92H28Z',
    7: 'M14 9H142V13C108 62 98 112 98 169H42C42 122 72 82 113 46H52C32 46 21 52 17 66H14Z',
    8: 'M86 9C118 9 140 21 140 41C140 58 124 63 108 70C131 82 151 97 151 123C151 155 118 169 74 169C38 169 14 158 14 134C14 118 28 110 47 100C32 87 18 74 18 52C18 25 48 9 86 9Z - M85 11.5C100 11.5 109 26 109 45C109 55 107 62 105.5 67.5C92 60 69 46 69 28C69 17 76 11.5 85 11.5Z M51 102C70 110 93 125 93 145C93 158 84 166.5 72 166.5C55 166.5 44 151 44 131C44 120 48 110 51 102Z',
    9: 'M80 9C120 9 147 38 147 78C147 125 105 162 32 169C74 155 88 128 89.5 90C80 99 70 104 55 104C32 104 14 86 14 62C14 32 40 9 80 9Z - M77 11.5C85 11.5 90 32 90 60C90 72 90 80 89.5 86C86 89 83 90 79 90C72 90 69 76 69 52C69 28 71 11.5 77 11.5Z',
}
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


def even_digits(source):
    """The digits that all have the same height, where a font has them besides its usual ones."""
    if 'GSUB' not in source:
        return {}
    table = source['GSUB'].table
    lookups = {i for f in table.FeatureList.FeatureRecord if f.FeatureTag == 'lnum' for i in f.Feature.LookupListIndex}
    return {a: b for i in lookups for sub in table.LookupList.Lookup[i].SubTable for a, b in getattr(sub, 'ExtSubTable', sub).mapping.items()}


def circle(pen, x, top, r, hole=False):
    """Font outlines run clockwise, and holes the other way around."""
    y, k = 1000 - top, r * 0.4142
    if hole:
        pen = ReverseContourPen(pen)
    pen.qCurveTo((x + r, y - k), (x + k, y - r), (x - k, y - r), (x - r, y - k), (x - r, y + k), (x - k, y + r), (x + k, y + r), (x + r, y + k), None)
    pen.closePath()


def circles(*all_of_them):
    pen = TTGlyphPen(None)
    for one in all_of_them:
        circle(pen, *one)
    return pen.glyph()


def dots():
    return circles(*((x, top, DOT_RADIUS) for x, top in DOTS))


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


def own_digits():
    """OWN as a font, to be used like the others."""
    glyphs, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {}
    for digit in DIGITS:
        solid, _, holes = OWN[9 if digit == 6 else digit].partition(' - ')
        glyph = TTGlyphPen(None)
        # Font outlines run clockwise with y upward, and holes the other way around.
        place = (-6, 0, 0, 6, 6 * 161, -6 * 9) if digit == 6 else (6, 0, 0, -6, 0, 6 * 169)
        for path, pen in ((solid, Cu2QuPen(glyph, 0.5)), (holes, ReverseContourPen(Cu2QuPen(glyph, 0.5)))):
            parse_path(path, TransformPen(pen, place))
        glyphs[f'd{digit}'] = glyph.glyph()
        widths[f'd{digit}'] = 960
        mapping[0x30 + digit] = f'd{digit}'
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(mapping)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({g: (widths[g], getattr(builder.font['glyf'][g], 'xMin', 0) or 0) for g in glyphs})
    builder.setupHorizontalHeader(ascent=960, descent=0)
    builder.setupNameTable({'copyright': 'Koalander'})
    return builder.font


def clock(name, family, source, first_code, stretch):
    glyphs, cmap, even = source.getGlyphSet(), source.getBestCmap(), even_digits(source)
    originals = [even.get(cmap[first_code + digit], cmap[first_code + digit]) for digit in DIGITS]
    boxes = [bounds(glyphs, original) for original in originals]
    # The Persian zero is only a dot, so sizes are taken from the one there.
    _, y0, _, y1 = boxes[0 if first_code == 0x30 else 1]
    scale = min(HEIGHT / (y1 - y0), WIDEST / stretch / max(right - left for left, _, right, _ in boxes))
    middle = (y0 + y1) / 2
    out, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {0x3A: 'dots', ord('x'): 'x'}
    for place, (x, top) in enumerate(CENTERS, 1):
        for digit in DIGITS:
            left, bottom, right, _ = boxes[digit]
            # What leaves the face would be cut off, so long tails move their digit up, and wide digits to the right.
            across = max(x - scale * stretch * (left + right) / 2, 4 - scale * stretch * left)
            up = max(1000 - top - scale * middle, 4 - scale * bottom)
            glyph = f'd{digit}.p{place}'
            out[glyph] = draw(glyphs, originals[digit], (scale * stretch, 0, 0, scale, across - (place - 1) * STEP, up))
            widths[glyph] = STEP
    for digit in DIGITS:
        out[f'd{digit}'] = draw(glyphs, originals[digit], (scale, 0, 0, scale, 0, 0))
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
    rows = add_rows(out, widths, mapping, [box[2] - box[0] for box in boxes], [(box[0] + box[2]) / 2 for box in boxes], scale, middle)
    save(name, family, out, widths, mapping, 1000, 1000, 0, source, f'feature ccmp {{\n{rows}\n{rules}\n}} ccmp;')


def add_rows(out, widths, mapping, sizes, centers, scale, middle):
    """The digits once more for each of ROWS, as references to the ones that are there."""
    rules, plain = [], [f'd{digit}' for digit in DIGITS]
    for letter, (width, height, widest, line, places, colon) in ROWS.items():
        step = width // 5
        k = min(height / HEIGHT, widest / (scale * max(sizes)))
        out[letter], widths[letter], mapping[ord(letter)] = TTGlyphPen(None).glyph(), step, letter
        blank = f'{letter}.blank'
        out[blank], widths[blank] = TTGlyphPen(None).glyph(), step
        before = [letter]
        for place, x in enumerate(places, 1):
            names = [f'd{digit}.{letter}{place}' for digit in DIGITS]
            for digit, glyph in enumerate(names):
                pen = TTGlyphPen(out)
                pen.addComponent(f'd{digit}', (k, 0, 0, k, round(x - k * scale * centers[digit] - place * step), round(1000 - line - k * scale * middle)))
                out[glyph], widths[glyph] = pen.glyph(), step
            rules.append(f"  sub [{' '.join(before)}] [{' '.join(plain)}]' by [{' '.join(names)}];")
            before = names
        if len(places) < 4:
            rules.append(f"  sub [{' '.join(before + [blank])}] [{' '.join(plain)}]' by {blank};")
        if colon:
            x, r = colon
            gap = height * .24
            glyph = f'{letter}.colon'
            out[glyph], widths[glyph] = circles((x - step, line - gap, r), (x - step, line + gap, r)), step
            rules += [f"  sub {letter} x' by {glyph};", f"  sub [{glyph} {blank}] x' by {blank};"]
    return '\n'.join(rules)


def marks():
    """Dots, a ring, a disc with the minutes, and hands, each turned to the time by the digits after its letter."""
    step, tens = 200, range(6)
    empty = lambda: TTGlyphPen(None).glyph()
    out, widths, mapping, rules = {'.notdef': empty()}, {'.notdef': 0}, {}, []

    def add(glyph, drawing, width=step):
        out[glyph], widths[glyph] = drawing, width

    def at(turn, reach, shift=0):
        """A point on a circle around the middle, for a part of a full turn from the top."""
        return 500 + reach * sin(2 * pi * turn) - shift * step, 500 - reach * cos(2 * pi * turn)

    def minute(n, shift=0):
        return (*at(n / 60, 462, shift), 20 if n % 5 == 0 else 13)

    def hand(turn, length, tail, width, shift, hub=0):
        """A bar with round ends, from behind the middle outward."""
        pen, r = TTGlyphPen(None), width / 2
        ux, uy = sin(2 * pi * turn), cos(2 * pi * turn)
        place = (uy, -ux, ux, uy, 500 - shift * step, 500)
        k = r * .5523
        turned = TransformPen(Cu2QuPen(pen, 0.5), place)
        turned.moveTo((-r, -tail))
        turned.lineTo((-r, length))
        turned.curveTo((-r, length + k), (-k, length + r), (0, length + r))
        turned.curveTo((k, length + r), (r, length + k), (r, length))
        turned.lineTo((r, -tail))
        turned.curveTo((r, -tail - k), (k, -tail - r), (0, -tail - r))
        turned.curveTo((-k, -tail - r), (-r, -tail - k), (-r, -tail))
        turned.closePath()
        if hub:
            circle(pen, 500 - shift * step, 500, hub)
        return pen.glyph()

    for digit in DIGITS:
        add(f'd{digit}', empty())
        mapping.update({code: f'd{digit}' for code in codes(digit)})
    any_digit = '[' + ' '.join(f'd{digit}' for digit in DIGITS) + ']'
    ring = TTGlyphPen(None)
    circle(ring, 500, 500, 386)
    circle(ring, 500, 500, 374, hole=True)
    static = {'F': circles(*(minute(n) for n in range(60))), 'O': ring.glyph(), 'C': circles(*((*at(n / 12, 440), 32 if n % 3 == 0 else 20) for n in range(12)))}
    for letter in 'FOCRDNPHM':
        add(letter, static.get(letter) or empty())
        mapping[ord(letter)] = letter
    texts = {'N': TTFont(GOOGLE / 'inter/700Bold/Inter_700Bold.ttf'), 'P': TTFont(GOOGLE / 'vazirmatn/700Bold/Vazirmatn_700Bold.ttf')}
    for letter, source in texts.items():
        glyphs, cmap = source.getGlyphSet(), source.getBestCmap()
        k, first = 1000 / source['head'].unitsPerEm * .118, 0x30 if letter == 'N' else 0x6F0
        for digit in DIGITS:
            original = cmap[first + digit]
            add(f'{letter}{digit}', draw(glyphs, original, (k, 0, 0, k, 0, 0)))
            widths[f'{letter}{digit}'] = round(k * glyphs[original].width)
    for ten in tens:
        add(f'R.t{ten}', circles(*(minute(n, 3) for n in range(10 * ten))))
        rules.append(f"  sub R {any_digit} {any_digit} d{ten}' by R.t{ten};")
        for digit in DIGITS:
            n = 10 * ten + digit
            add(f'R.{n}', circles(*(minute(m, 4) for m in range(10 * ten, n + 1))))
            rules.append(f"  sub R.t{ten} d{digit}' by R.{n};")
            x, top = at(n / 60, 380, 4)
            add(f'D.{n}', circles((x, top, 105)))
            add(f'M.{n}', hand(n / 60, 350, 70, 26, 4, 46))
            for letter in 'DM':
                rules.append(f"  sub {letter} {any_digit} {any_digit} d{ten} d{digit}' by {letter}.{n};")
            for letter in texts:
                pen = TTGlyphPen(out)
                left, right = f'{letter}{ten}', f'{letter}{digit}'
                x0 = x - (widths[left] + widths[right]) / 2
                pen.addComponent(left, (1, 0, 0, 1, round(x0), round(1000 - top - 42)))
                pen.addComponent(right, (1, 0, 0, 1, round(x0 + widths[left]), round(1000 - top - 42)))
                add(f'{letter}.{n}', pen.glyph())
                rules.append(f"  sub {letter} {any_digit} {any_digit} d{ten} d{digit}' by {letter}.{n};")
        for hour in range(1, 13):
            add(f'H.{hour}.{ten}', hand((hour + (ten * 10 + 5) / 60) / 12, 215, 70, 58, 3))
            rules.append(f"  sub H d{hour // 10} d{hour % 10} d{ten}' by H.{hour}.{ten};")
    save('clock_marks.ttf', 'Koalander Clock Marks', out, widths, mapping, 1000, 1000, 0, texts['N'], 'feature ccmp {\n' + '\n'.join(rules) + '\n} ccmp;')


def dial(name, family, source):
    """Digits in a row for the day dial, as tall as those of Inter so that any font fits its measures."""
    glyphs, cmap, even = source.getGlyphSet(), source.getBestCmap(), even_digits(source)
    originals = [even.get(cmap[0x30 + digit], cmap[0x30 + digit]) for digit in DIGITS]
    boxes = [bounds(glyphs, original) for original in originals]
    _, y0, _, y1 = boxes[0]
    scale = min(727 / (y1 - y0), 700 / max(right - left for left, _, right, _ in boxes))
    # Smaller digits stay centered at the height of the larger ones.
    lift = 363 - scale * (y0 + y1) / 2
    out, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {}
    for digit in DIGITS:
        left, _, right, _ = boxes[digit]
        out[f'd{digit}'] = draw(glyphs, originals[digit], (scale, 0, 0, scale, 25 - scale * left, lift))
        widths[f'd{digit}'] = round(scale * (right - left)) + 50
        mapping.update({code: f'd{digit}' for code in codes(digit)})
    save(name, family, out, widths, mapping, 1000, 969, 242, source)


def inter_dial():
    source = TTFont(GOOGLE / 'inter/700Bold/Inter_700Bold.ttf')
    glyphs, cmap = source.getGlyphSet(), source.getBestCmap()
    zero = {lookup: mapping for table in source['GSUB'].table.FeatureList.FeatureRecord if table.FeatureTag == 'zero' for lookup in table.Feature.LookupListIndex for mapping in [source['GSUB'].table.LookupList.Lookup[lookup].SubTable[0]]}
    slashed = next(getattr(m, 'ExtSubTable', m).mapping[cmap[0x30]] for m in zero.values())
    out, widths, mapping = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': 0}, {}
    for digit in DIGITS:
        original = slashed if digit == 0 else cmap[0x30 + digit]
        out[f'd{digit}'] = draw(glyphs, original, (1, 0, 0, 1, 0, 0))
        widths[f'd{digit}'] = glyphs[original].width
        mapping.update({code: f'd{digit}' for code in codes(digit)})
    head = source['hhea']
    save('dial_latin.ttf', 'Koalander Dial', out, widths, mapping, source['head'].unitsPerEm, head.ascent, -head.descent, source)


if __name__ == '__main__':
    for name, path, stretch in CLOCKS:
        # Not named after the original: some of these fonts reserve their name for unchanged copies.
        clock(f'clock_{name}.ttf', f'Koalander Clock {CLOCKS.index((name, path, stretch)) + 1}', TTFont(Path(sys.argv[1]) / path), 0x30, stretch)
    clock('clock_koalander.ttf', 'Koalander Clock Own', own_digits(), 0x30, 1.03)
    clock('clock_persian.ttf', 'Koalander Clock Persian', TTFont(GOOGLE / 'vazirmatn/900Black/Vazirmatn_900Black.ttf'), 0x6F0, 1)
    for number, (name, path, _) in enumerate(CLOCKS, 1):
        dial(f'dial_{"abril" if name == "latin" else name}.ttf', f'Koalander Dial {number}', TTFont(Path(sys.argv[1]) / path))
    dial('dial_koalander.ttf', 'Koalander Dial Own', own_digits())
    marks()
    inter_dial()
