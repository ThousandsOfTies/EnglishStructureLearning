"""Plan, register, and audit original-curriculum artwork. Generation uses the built-in image tool.

This script never calls an image API and never marks a missing image as ready.
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import struct
import tempfile
import time

from curriculum_text import has_second_person
from curriculum.question_families import EVENT_OVERVIEWS

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'data/construction-illustrations.json'
PLAN = ROOT / 'data/construction-artwork-plan.json'
PROMPTS = ROOT / 'docs/illustration-prompts.json'
STAGED = ROOT / '.review-tmp/construction-artwork'
WEEKDAY_ICONS = {'月曜日': 'crescent moon', '火曜日': 'flame', '水曜日': 'water droplet',
                 '木曜日': 'tree', '金曜日': 'gold coin', '土曜日': 'planet Saturn with a clearly visible ring',
                 '日曜日': 'bright yellow sun disk with eight golden rays'}

STYLE = ('Use case: illustration-story. Single landscape 3:2 wordless educational illustration for a Japanese 10-year-old. '
         'Polished warm children\'s book watercolor/gouache, soft dark outlines, cream background, large readable figures, '
         'cohesive dense composition. Absolutely no text, letters, numerals, signage, logos or watermarks, even on books/buildings. '
         'The star-clip girl has a chestnut bob, yellow star hairclip, coral cardigan, cream shirt and teal skirt. '
         'Use the character at the balloon tail as the visual style reference for all children. '
         'When the same child appears inside, match their face, eye shape and proportions. Keep other children individually recognizable. '
         'In open human eyes, show a small sliver of warm ivory sclera beside the iris, visibly lighter than the skin, '
         'as in the presenting girl reference. Keep natural closed eyes for expressions that call for them. '
         'Use supporting characters ONLY when explicitly required by the viewpoint below. Never add companions to a solo actor. '
         'Use a rectangular speech balloon with four sharp 90-degree corners and a triangular tail to the speaker. Never round the balloon corners. Border and fill colors may vary. '
         'Keep identities/outfits consistent across the scene and temporal variants. ')


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, value):
    # A watcher may briefly hold a JSON file open on Windows. Never truncate it in place.
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, suffix='.tmp', delete=False) as stream:
        stream.write(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
        temporary = Path(stream.name)
    try:
        for attempt in range(5):
            try:
                os.replace(temporary, path)
                break
            except OSError:
                if attempt == 4:
                    raise
                time.sleep(.1)
    finally:
        if temporary.exists():
            temporary.unlink()


def register_perfect_comparisons(examples, manifest):
    """Reuse the matching past panel and its details, adding only the four time marks."""
    images = manifest['images']
    # Percentages of the image: first mark, speaker's face, top and bottom.
    # These normalized panels use the modern past layout in compose_advanced_art.cjs.
    painted_layouts = {
        name + '-past.webp': [53.3, 76.4, 3.1, 63.0]
        for name in ('build-be-noun-4', 'build-be-adjective-4', 'build-be-adjective-5')
    }
    changed = False
    for q in examples:
        if q['level'] != 2 or q.get('meaning') != 'experience' or q['group'] == 'tense-pictures':
            continue
        previous = images.get(q['id'])
        if previous and 'perfectTrail' not in previous:
            continue  # An independently illustrated perfect takes precedence.
        source_id = q['contrastFamily'] + '-past'
        source = images[source_id]
        face_x = 78.5 if has_second_person(q['en']) else 80
        layout = painted_layouts.get(Path(source['file']).name, [55, face_x, 2.8, 63.4])
        art = {key: value for key, value in source.items() if key not in {'alt', 'review', 'clue', 'originalPanel'}}
        art.update(reusedFrom=source_id, perfectTrail=layout, clue='',
                   alt=q['ja'] + '左の場面から今の話し手に向かって、4本の線が短く淡くなる。')
        if previous != art:
            images[q['id']] = art
            changed = True
    if changed:
        write(MANIFEST, manifest)


def prompt_for(q):
    scene = q.get('scene', {})
    art = scene.get('art', [])
    event_id = art[1] if art and art[0] in ('date', 'clock', 'clock?') else q.get('id')
    if event_id in EVENT_OVERVIEWS:
        people = 'Show people only as small anonymous groups in the distance'
        if EVENT_OVERVIEWS[event_id] == 'event-school-trip':
            people = ('Show schoolchildren from behind boarding a yellow coach in single file. '
                      'Keep them at a natural scale, about two-thirds of the door opening height')
        return (
            'Wordless watercolor picture book illustration on cream paper. A small girl with a chestnut bob, '
            'yellow star hairclip and coral cardigan speaks on the left, outside a rectangular balloon on the right. '
            'Inside, show a wide view of the event. Keep the venue or vehicle prominent. '
            f'{people}, with no featured faces, narrator or recognizable friends. '
            'No writing, dates or clocks. The app supplies the calendar separately. '
            'Scene reference: ' + EVENT_OVERVIEWS[event_id] + '. Sentence for context only: ' + q['en'])
    subject = q.get('slots', {}).get('S', {}).get('en') or next((text for role, text, *_ in q.get('blocks', []) if role == 'S'), '')
    addressed = has_second_person(q['en']) or q.get('id') == 'level3-27'
    distant = subject.lower().split()[:1] == ['that'] and scene.get('art', [''])[0].rstrip('?') in ('name', 'owner', 'price')
    shared = subject.lower().startswith('the ') and scene.get('listener')
    narrator = 'Exactly one person OUTSIDE the balloon: the star-clip girl in coral speaks and gestures toward the scene. '
    if addressed:
        narrator = ('Outside the balloon the boy in the blue hoodie is the speaker, and the star-clip girl in coral is the listener. '
                    'The boy and the girl face each other. '
                    'The tail points to the speaking boy. The same listener is recognizable by her outfit and star clip '
                    'whenever the listener is shown in the event. ')
        if 'あなたたち' in q['ja']:
            narrator += 'The lavender ponytail girl is the second listener and also faces the boy. Match both listeners in the event when it depicts them. '
    elif shared or distant:
        narrator = ('Outside the balloon the star-clip girl speaks to the listening boy in a blue hoodie. '
                    'Only the girl is at the tip of the tail. ')
    if shared:
        narrator += 'Inside, put the known object BETWEEN the girl on the left and the boy on the right. '
    elif distant and art[0] != 'name?':
        narrator += 'Inside, group both children on the left, with the speaker pointing to the distant object on the far right. '
    viewpoint = {
        'i': 'Inside the balloon, the actor is the same star-clip girl with matching clothes and hairclip. ',
        'you': 'Inside the balloon, the actor is the same listener. Include people required by the event. ',
        'he': 'Inside the balloon, the subject is a distinct third-party boy. ',
        'she': 'Inside the balloon, the subject is a distinct third-party girl with a dark ponytail and lavender clothes. ',
        'it': 'The subject is a small friendly green toy robot, clearly non-human. ',
        'we': ('Inside the balloon, show the star-clip girl with the co-actor specified in the brief. '
               'Leave space on the outer side of the speaker, away from the tail. '
               'The app places the matching silent companion there separately. '),
        'they': 'The subject group includes the lavender ponytail girl and a green-shirt boy, distinct from the speaker. ',
    }.get(subject.casefold(), 'Use the exact subject and participants in the brief. ' + scene.get('viewpoint', ''))
    meaning = q.get('meaning', '')
    if meaning == 'past':
        pose = 'with the listener to the left of the boy' if addressed else 'with body facing right and head looking back LEFT'
        layout = (f'Place the NOW narrator(s) at the RIGHT, {pose}. '
                  'Large balloon on LEFT contains the past event. No bars or timeline. ')
    elif meaning == 'ongoing':
        pose = 'looking at the listener' if addressed else 'head and eyes lifted slightly UP toward the event'
        layout = ('Current action inside the balloon; place the outside speaker directly under its horizontal center, '
                  f'{pose}. Triangle tail points down to this speaker. '
                  'Immediately outside the LEFT edge place exactly four equally tall, equally dark vertical narrow bars. '
                  'No timeline or arrows. ')
    elif meaning == 'experience':
        layout = ('Present perfect: the earlier event or state on the LEFT connects to the speaker on the RIGHT now. '
                  'Four narrow bars outside the RIGHT edge of the balloon become shorter and paler; '
                  'align the last one with the center of the speaker’s face. The app adds any calendar separately. ')
    else:
        layout = ('Small outside present-day speaker on LEFT; one large balloon on RIGHT illustrates the action concept or state. '
                  'Tail points to the outside speaker. Use ONE event scene, no repeated mini-panels, no timeline. '
                  'The app displays the calendar outside the illustration. ')
    if art and art[0] == 'name?' and subject.lower() == 'this':
        layout = ('Place the speaking girl below a wide balloon. Inside, the same girl points to a single large '
                  'upright navy question mark just beyond her fingertip. Leave the tabletop empty. '
                  'Keep the identity of the nearby object hidden. Omit any object, silhouette or outline. ')
    elif art and art[0] == 'name?' and distant:
        layout = ('Place the speaking girl and listening boy below a wide balloon. Inside, group both children '
                  'on the left. The girl points across a wide gap to a single upright navy question mark on the '
                  'far right. Leave the tabletop empty. Omit any object, silhouette or outline. ')
    elif art and art[0] == 'frequency':
        layout = ('Fill the balloon on the right with the action. Outside its left edge, above the speaker, '
                  'stack two seven-day calendar strips. Check one day on top and four days below in green. '
                  'Group both weeks with a brace and a single navy question mark on their right. ')
        if subject.lower() == 'we':
            narrator = ('Below the calendars, the star-clip girl speaks with the lavender ponytail girl beside her. '
                        'The tail points to the star-clip girl. ')
    elif art and art[0] == 'where':
        layout = ('Place the speaking girl and listening boy below a wide balloon. Inside, the girl shades her eyes '
                  'with her hand as she searches. Lay a large warm gray-brown question mark flat in perspective '
                  'beneath the object, with the curve behind it and the dot clearly visible in front. '
                  'Keep the mark distinct from the pale background. Omit map pins. ')
    if q.get('group') == 'come':
        layout += ('COMING, not going away: show actor(s) APPROACHING the viewer/narrator location, '
                   'entering the room or arriving through the park gate TOWARD the foreground. '
                   'For "here", the arrival point is the speaking location; do not invent a library destination. ')
    if q.get('group') == 'jump' and q.get('slots', {}).get('P1', {}).get('en') == 'a rope':
        layout += ('The rope is a STATIC LOW OBSTACLE tied securely between TWO short wooden posts on the ground. '
                   'Children jump OVER it without holding it. No floating rope, no unsupported handles, no skipping rope. ')
    if q.get('group') == 'swim':
        layout += ('Use appropriate modest swimming rashguards for the actor instead of school clothes: '
                   'coral for star-marker girl, blue for boy, lavender for ponytail girl. Keep identifying hair/face/colors. '
                   'Clearly show a child SWIMMING with arms stroking and legs kicking in shallow calm water, not walking or standing. '
                   'Show the specified pool, sea, or lake distinctly. Outside narrator keeps normal clothes. ')
    content = {'intended_sentence_DO_NOT_WRITE': q['en'], 'Japanese_scene_brief_DO_NOT_WRITE': q['ja']}
    if q.get('slots'):
        content['semantic_parts_DO_NOT_WRITE'] = {r: v['en'] for r, v in q['slots'].items() if v['en']}
    if q.get('pronounFocus'):
        content['pronoun_focus_DO_NOT_WRITE'] = q['pronounFocus']
        content['viewpoint_DO_NOT_WRITE'] = scene.get('viewpoint', '')
    if 'slots' not in q:
        content['focus_DO_NOT_WRITE'] = q.get('focus', '')
        layout += 'Illustrate the communicative situation; do not turn the English sentence or grammar into visual text. '
    return STYLE + layout + narrator + viewpoint + ' Event details: ' + json.dumps(content, ensure_ascii=False) + (
        ' Show exact action/state, destination, objects, recipient and ownership. No unrelated extra actions or objects. '
        'Do not reverse giver/recipient. Use plausible hands, feet and object contact. '
        'For going/coming, show approach to the destination, not walking away. '
        'For states like like/want/need, convey feeling/desire without replacing with an ongoing action. '
        'For negative/modal sentences convey the intended situation without text; UI supplies disambiguating hints. '
        'Fill frame with clear characters and scene; no tiny figures, large empty margins, or decorative collage.')


def prepare():
    data, manifest = read(ROOT / 'data/construction-examples.json'), read(MANIFEST)
    jobs = []
    for q in data['examples']:
        time = q.get('slots', {}).get('time', {})
        time_ja = time.get('ja', '')
        calendar_time = time.get('en') in ('yesterday', 'tomorrow', 'every day') or any(day in time_ja for day in WEEKDAY_ICONS)
        clue = f'時間のヒント：{time_ja}。' if time_ja and not calendar_time else ''
        if q.get('group') == 'come':
            clue += '話し手のいる場所へ近づいてきます。'
        if 'slots' not in q:
            clue = q.get('pictureHint', '')
        registered = manifest['images'].get(q['id'])
        jobs.append({'id': q['id'], 'level': q['level'], 'group': q.get('group', 'level' + str(q['level'])),
                     'family': q.get('contrastFamily', q['id']), 'sentence': q['en'],
                     'file': registered['file'] if registered else 'assets/construction/' + q['id'] + '.png',
                     'alt': q['ja'].rstrip('。') + '場面', 'clue': clue,
                     'status': 'ready' if q['id'] in manifest['images'] else 'generated' if (STAGED / (q['id'] + '.json')).exists() else 'pending', 'prompt': prompt_for(q)})
    plan = {'version': 1, 'generationTool': 'built-in image_gen', 'total': len(jobs),
            'ready': len(manifest['images']), 'pending': len(jobs) - len(manifest['images']), 'jobs': jobs}
    plan['awaitingReview'] = sum(j['status'] == 'generated' for j in jobs)
    write(PLAN, plan)
    groups = list(dict.fromkeys(j['group'] for j in jobs))
    lines = ['# オリジナル教材の作画状況', '',
             f"全{len(jobs)}文 / 作画・登録済み{plan['ready']}文 / 未登録{plan['pending']}文（うち生成済み・確認待ち{plan['awaitingReview']}文）。", '',
             '生成には内蔵の画像生成を使います。この表と予定表の作成だけでは画像は生成されません。',
             '画像を目視で確認してから、対応表に登録して画面を再生成します。'
             + ('全件の作画・登録が完了しました。' if plan['pending'] == 0 else '全件作画は進行中です。'), '',
             '| テーマ | 登録済み | 全文 |', '| --- | ---: | ---: |']
    for group in groups:
        items = [j for j in jobs if j['group'] == group]
        lines.append(f"| {group} | {sum(j['status'] == 'ready' for j in items)} | {len(items)} |")
    (ROOT / 'docs/construction-artwork-status.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return plan


def register(args):
    plan = prepare()
    job = next((j for j in plan['jobs'] if j['id'] == args.id), None)
    if not job:
        raise ValueError('Unknown example: ' + args.id)
    manifest = read(MANIFEST)
    if args.id in manifest['images']:
        raise ValueError('Already registered; do not overwrite: ' + args.id)
    source = Path(args.source).resolve()
    header = source.read_bytes()[:24]
    if header[:8] != b'\x89PNG\r\n\x1a\n' or min(struct.unpack('>II', header[16:24])) < 512:
        raise ValueError('Expected a full-size generated PNG')
    target = ROOT / job['file']
    if target.exists():
        raise FileExistsError(target)
    target.parent.mkdir(exist_ok=True)
    shutil.copyfile(source, target)
    manifest['status'] = 'in-progress'
    manifest['images'][args.id] = {'file': job['file'], 'alt': args.alt or job['alt'],
                                   'clue': job['clue'], 'review': args.review}
    write(MANIFEST, manifest)
    history = read(PROMPTS)
    history['status'] = 'in-progress'
    staged = STAGED / (args.id + '.json')
    used_prompt = args.prompt or (read(staged)['prompt'] if staged.exists() else job['prompt'])
    history['images'].append({'exampleId': args.id, 'file': job['file'], 'prompt': used_prompt})
    write(PROMPTS, history)
    prepare()
    print(args.id + ': registered')


def review_sheet(args):
    """Show small previews, never the original image payloads, in chat history."""
    from PIL import Image, ImageDraw, ImageOps

    plan = prepare()
    selected = [j for j in plan['jobs'] if j['status'] == 'generated'
                and (not args.group or j['group'] == args.group)][:9]
    if not selected:
        print('No staged images awaiting review.')
        return
    sheet = Image.new('RGB', (1440, 340 * ((len(selected) + 2) // 3)), 'white')
    draw = ImageDraw.Draw(sheet)
    for index, job in enumerate(selected):
        staged = read(STAGED / (job['id'] + '.json'))
        with Image.open(staged['source']) as source:
            preview = ImageOps.contain(source.convert('RGB'), (476, 312))
        x, y = index % 3 * 480, index // 3 * 340
        sheet.paste(preview, (x + (480 - preview.width) // 2, y + 24))
        draw.text((x + 8, y + 5), job['id'], fill='black')
    output = Path(args.output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    # Keep the encoded request small even when many batches are reviewed.
    for quality in (82, 70, 55, 40):
        sheet.save(output, format='JPEG', quality=quality, optimize=True)
        if output.stat().st_size <= 512_000:
            break
    if output.stat().st_size > 512_000:
        raise ValueError('Review sheet exceeds 512 KB; do not embed it in chat.')
    print(json.dumps({'file': str(output), 'bytes': output.stat().st_size,
                      'ids': [j['id'] for j in selected]}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('prepare')
    next_parser = sub.add_parser('next')
    next_parser.add_argument('--limit', type=int, default=4)
    reg = sub.add_parser('register')
    reg.add_argument('--id', required=True)
    reg.add_argument('--source', required=True)
    reg.add_argument('--review', required=True, help='Human/model visual review note; inspect image before registering.')
    reg.add_argument('--alt')
    reg.add_argument('--prompt', help='Exact prompt used, when the plan was revised after generating.')
    stage = sub.add_parser('stage')
    stage.add_argument('--id', required=True)
    stage.add_argument('--source', required=True)
    stage.add_argument('--prompt', required=True)
    review = sub.add_parser('review-sheet', help='Create a JPEG preview of up to nine staged images, capped at 512 KB.')
    review.add_argument('--group')
    review.add_argument('--output', default='.review-tmp/construction-review.jpg')
    args = parser.parse_args()
    if args.command == 'review-sheet':
        review_sheet(args)
    elif args.command == 'stage':
        if not any(q['id'] == args.id for q in read(ROOT / 'data/construction-examples.json')['examples']):
            raise ValueError('Unknown example')
        if not Path(args.source).is_file():
            raise FileNotFoundError(args.source)
        STAGED.mkdir(parents=True, exist_ok=True)
        write(STAGED / (args.id + '.json'), {'id': args.id, 'source': args.source, 'prompt': args.prompt})
        print(args.id + ': staged for review')
    elif args.command == 'register':
        register(args)
    else:
        plan = prepare()
        if args.command == 'next':
            print(json.dumps([j for j in plan['jobs'] if j['status'] == 'pending'][:args.limit], ensure_ascii=True))
        else:
            print(json.dumps({k: plan[k] for k in ('total', 'ready', 'pending')}))


if __name__ == '__main__':
    main()
