"""Generate checked-in WOFF2 files. Local maintenance only; never a build step.

Install fonttools[woff] in a temporary environment, then run this script.
No subsetting: preserve every supported character, variable axis and metric.
"""
from pathlib import Path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1] / 'src/assets/fonts'
for name in ('inter', 'inter-tight', 'fraunces'):
    source = root / f'{name}-variable.ttf'
    output = source.with_suffix('.woff2')
    font = TTFont(source, recalcTimestamp=False)
    font.flavor = 'woff2'
    font.save(output)
    converted = TTFont(output, recalcTimestamp=False)
    original = TTFont(source, recalcTimestamp=False)
    assert original.getBestCmap() == converted.getBestCmap(), name
    assert original.getGlyphOrder() == converted.getGlyphOrder(), name
    assert original['hmtx'].metrics == converted['hmtx'].metrics, name
    for tag in ('fvar', 'OS/2', 'hhea'):
        assert original[tag].compile(original) == converted[tag].compile(converted), (name, tag)
    assert output.stat().st_size < source.stat().st_size, name
    print(f'{name}: {source.stat().st_size:,} -> {output.stat().st_size:,} bytes; glyphs, axes and metrics verified')
