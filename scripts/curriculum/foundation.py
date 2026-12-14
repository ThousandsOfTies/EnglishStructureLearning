"""Build introductory lessons, their location variants, and the reviewed links."""
import json

from construction_scenes import annotate_scene
from curriculum_text import has_second_person, slot

from . import PRACTICE_SLOTS


def foundation_lessons(rows, data_dir):
    models = {q['id']: q for q in rows}
    # Pronoun contrasts use the same English "You" for one listener and several.
    # The foundation specifies plural listeners explicitly as ["You", "あなたたち"].
    subjects = {q['slots']['S']['en']: q['slots']['S'] for q in rows if not q.get('pronounFocus')}
    lessons = []
    for spec in json.loads((data_dir / 'foundation-lessons.json').read_text(encoding='utf-8')):
        model = models[spec['model']]
        slots = {k: dict(v) for k, v in model['slots'].items()}
        slots.update(place=slot(), time=slot())
        if 'subject' in spec:
            subject = spec['subject']
            if isinstance(subject, str):
                slots['S'] = subjects[subject]
            else:
                en, ja = subject
                slots['S'] = slot(ja, en)
        for role in ('support', 'predicate'):
            if role in spec:
                slots[role]['en'] = spec[role]
        if 'predicateJa' in spec:
            slots['predicate']['ja'] = spec['predicateJa']
        for role in ('P1', 'P2'):
            if role in spec:
                en, ja = spec[role]
                slots[role] = slot(ja, en)
        q = {k: spec.get(k, model[k]) for k in ('group', 'theme', 'frame', 'meaning')}
        if spec.get('omitP2'):
            assert slots['P1']['en'] and slots['P2']['en'], spec['key']
            slots['P2'] = slot()
            q['frame'] = 'one-parameter'
        blocks = [[k, slots[k]['en']] for k in PRACTICE_SLOTS if slots[k]['en']]
        q.update(id='intro-' + spec['key'], level=1, practiceFormat='slots', slots=slots,
                 blocks=blocks, ja=spec['ja'], en=' '.join(word for _, word in blocks) + '.')
        if 'japanesePattern' in spec:
            q['japanesePattern'] = spec['japanesePattern']
        annotate_scene(q)
        if 'art' in spec:
            q['scene']['art'] = spec['art']
        if has_second_person(q['en']):
            q['scene']['speaker'] = '青い服の男の子'
            q['scene']['listener'] = ('星の髪飾りの女の子と紫の服の女の子' if slots['S']['ja'] == 'あなたたち'
                                      else '星の髪飾りの女の子')
            if slots['S']['en'] == 'I':
                q['scene']['viewpoint'] = '外で話す男の子が枠の中でも主役。星の髪飾りの女の子が聞き手。'
            elif slots['S']['ja'] == 'あなたたち':
                q['scene']['viewpoint'] = '男の子が二人に話し、枠の中にはその二人を一緒に描く。'
        q['scene']['timeCue'] = '時の手がかりは使わない。'
        lessons.append(q)
    return lessons


def location_forms(foundation):
    """Reuse each illustrated location as a complement in all four courses."""
    pasts, negatives, questions = [], [], []
    for base in foundation:
        if base['group'] != 'be-location':
            continue
        slots = base['slots']
        s, be, predicate = (slots[key] for key in ('S', 'support', 'predicate'))
        place = predicate['en']
        prefix = base['id'].replace('intro-', 'location-')
        common = dict(theme=base['theme'], listeningFamily=prefix, focus='場所を補語にする be の文')
        base['listeningFamily'] = prefix
        past_slots = {**slots, 'support': slot('であった', 'was'), 'time': slot('昨日', 'yesterday')}
        past = dict(common, id=prefix + '-past', level=2, group='be-location', meaning='past',
                    frame=base['frame'], practiceFormat='slots', slots=past_slots,
                    blocks=[[r, past_slots[r]['en']] for r in PRACTICE_SLOTS if past_slots[r]['en']],
                    en=f"{s['en']} was {place} yesterday.",
                    ja=base['ja'].replace('は', 'は昨日', 1).replace('います。', 'いました。').replace('あります。', 'ありました。'))
        annotate_scene(past)
        pasts.append(past)
        negatives.append(dict(common, id=prefix + '-negative', level=3, unit='not-state', practiceFormat='modifiers',
                              base=base['en'], en=f"{s['en']} {be['en']} not {place}.",
                              ja=base['ja'].replace('います。', 'いません。').replace('あります。', 'ありません。'),
                              blocks=[['S', s['en'], s['ja']], ['否定', be['en'] + ' not', '〜ではない'],
                                      ['述語の残り', place, predicate['ja']]]))
        subject = {'I': 'you', 'A cat': 'the cat'}.get(s['en'], s['en'].lower())
        question_be = 'Are' if subject == 'you' else 'Is'
        question_ja = base['ja'].replace('私は', 'あなたは').replace('。', 'か。')
        blocks = [['question-marker', '', 'かどうか'], ['be', question_be, 'である'],
                  ['S', subject, 'あなた' if subject == 'you' else s['ja']], ['述語', place, predicate['ja']]]
        questions.append(dict(common, id=prefix + '-question', level=4, unit='whether', practiceFormat='ordered',
                              base=f"{subject.capitalize()} {question_be.lower()} {place}.",
                              en=f'{question_be} {subject} {place}?', ja=question_ja,
                              question=dict(token='whether', spoken=False, target='truth'),
                              blocks=blocks))
    return pasts, negatives, questions


def link_foundations(examples, data_dir):
    """Tense and modal variants inherit the reviewed link of their source scene."""
    by_id = {q['id']: q for q in examples}
    links = {}
    families = json.loads((data_dir / 'foundation-links.json').read_text(encoding='utf-8'))
    for foundation, originals in families.items():
        if foundation not in by_id or by_id[foundation]['level'] != 1:
            raise ValueError(f'Unknown Level 1 foundation: {foundation}')
        for original in originals:
            if original not in by_id or by_id[original]['level'] == 1 or original in links:
                raise ValueError(f'Invalid or repeated upper-level source: {original}')
            links[original] = foundation

    for q in examples:
        if q['level'] == 1:
            continue
        source = q['id']
        visited = set()
        while source not in links:
            if source not in by_id or source in visited:
                raise ValueError(f'Missing Level 1 link for {q["id"]} (source {source})')
            visited.add(source)
            scene = by_id[source]
            source = scene.get('derivedFrom') or scene.get('contrastFamily')
        q['foundationId'] = links[source]
