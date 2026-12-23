"""Build the original curriculum app; never run the legacy 640-lesson builder."""
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import NamedTemporaryFile

from construction_artwork import register_perfect_comparisons

ROOT = Path(__file__).resolve().parents[1]
ART_ROOT = (ROOT / 'assets/construction').resolve()
APP_SCRIPTS = (
    'construction-vocab.js', 'core/grading.js', 'core/choices.js',
    'core/navigation.js', 'core/listening-foundation.js', 'core/listening-tense.js',
    'core/listening-advanced.js', 'core/listening.js', 'core/comparison.js', 'core/progress.js',
    'construction-practice.js', 'core/session.js',
    'ui/part-layout.js', 'ui/scene-artwork.js', 'ui/level-guides.js',
    'ui/menu.js', 'ui/drawer.js', 'ui/backup.js', 'ui/drag-cards.js', 'ui/speech.js', 'ui/pages.js',
    'ui/result.js', 'ui/exercise.js', 'construction-ui.js',
)
# Keep the original cascade, including the responsive overrides between sections.
APP_STYLES = (
    'base.css', 'practice.css', 'lessons.css', 'illustrations.css',
    'controls.css', 'drawer-and-guides.css', 'answers.css', 'listening.css',
)


def check_image(key, filename):
    image = (ROOT / filename).resolve()
    if not image.is_relative_to(ART_ROOT) or not image.is_file():
        raise ValueError(f'Invalid illustration asset for {key}: {filename}')


def inline_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def join_sources(folder, filenames):
    return '\n'.join((folder / filename).read_text(encoding='utf-8') for filename in filenames)


def main():
    subprocess.run([sys.executable, str(ROOT / 'scripts/build_construction_examples.py')], check=True)
    curriculum = json.loads((ROOT / 'data/construction-examples.json').read_text(encoding='utf-8'))
    illustrations = json.loads((ROOT / 'data/construction-illustrations.json').read_text(encoding='utf-8'))
    register_perfect_comparisons(curriculum['examples'], illustrations)
    examples = {q['id']: q for q in curriculum['examples']}
    # Scene descriptions and picture hints guide illustrators during authoring.
    for q in examples.values():
        q.pop('pictureHint', None)
        q.pop('scene', None)
    details = illustrations['details']
    for key, detail in details.items():
        if 'file' in detail:
            check_image(key, detail['file'])
    for key, illustration in illustrations['images'].items():
        if key not in examples:
            raise ValueError(f'Unknown illustration example: {key}')
        check_image(key, illustration['file'])
        if 'detail' in illustration and illustration['detail'] not in details:
            raise ValueError(f'Unknown illustration detail for {key}: {illustration["detail"]}')
        for other in illustration.get('compareWith', []):
            if not details.get(other, {}).get('file'):
                raise ValueError(f'Unknown comparison picture for {key}: {other}')
        illustration.pop('clue', None)
    src = ROOT / 'src'
    template = (src / 'construction-template.html').read_text(encoding='utf-8')
    sections = {
        '__CONSTRUCTION_CSS__': join_sources(src / 'styles', APP_STYLES),
        '__CONSTRUCTION_DATA__': inline_json(curriculum),
        '__ILLUSTRATION_DATA__': inline_json(illustrations),
        '__CONSTRUCTION_SCRIPT__': join_sources(src, APP_SCRIPTS),
    }
    for marker in sections:
        if template.count(marker) != 1:
            raise ValueError(f'Expected one {marker}')
    output = re.sub('|'.join(sections), lambda match: sections[match[0]], template)
    # Browsers may still have the previous local page mapped on Windows.
    with NamedTemporaryFile(mode='w', dir=ROOT, suffix='.tmp', encoding='utf-8', delete=False) as page:
        pending = Path(page.name)
        page.write(output)
    try:
        pending.replace(ROOT / 'index.html')
    finally:
        pending.unlink(missing_ok=True)
    print(f'Built original curriculum app: {len(curriculum["examples"])} examples, {len(illustrations["images"])} illustrated.')


if __name__ == '__main__':
    main()
