"""Reviewed links between a practice scene and its earlier sentences.

foundationId is the language model for the verb.  practiceBaseId is the specific
worked example in this course (including the right subject, objects and tense).
"""
from collections import defaultdict

from construction_scenes import annotate_scene
from construction_settings import UNITS
from curriculum_text import slot
from . import PRACTICE_SLOTS
from .validation import validate_block_exercise


# English/Japanese card pairs. Empty parts still have slots for the picture menu.
SUBJECTS = {'I': '私', 'You': 'あなた', 'He': '彼', 'She': '彼女', 'We': '私たち', 'They': '彼ら'}


def statement(key, theme, ja, subject, predicate, art, *, be='', obj=(), other=(),
              place=(), time=(), foundation=None, frame='one-parameter', meaning=None):
    """Build a stand-alone example without altering selection in advanced_variants."""
    key = 'pair-' + key
    if isinstance(subject, str):
        subject = (subject, SUBJECTS[subject])
    support = ('であった' if be else 'した') if meaning == 'past' else ('である' if be else 'する')
    parts = dict(S=subject, support=(be, support),
                 predicate=predicate, P1=obj, P2=other, place=place, time=time)
    slots = {role: slot(*reversed(part)) for role, part in parts.items()}
    blocks = [[k, slots[k]['en']] for k in PRACTICE_SLOTS if slots[k]['en']]
    q = dict(id=key, theme=theme, level=2 if foundation else 1, practiceFormat='slots',
             slots=slots, frame=frame, group='comparison', blocks=blocks, ja=ja,
             en=' '.join(word for _, word in blocks) + '.', meaning=meaning or ('state' if be else 'routine'))
    if foundation:
        q['foundationId'] = foundation
    annotate_scene(q)
    q['scene']['art'] = art
    return q


# The original hand-written modals include these statements as text only.
# The source already supplies its subject, object(s), place and time cards.
BASES = {
    '11': ('ride', '私は公園で自転車に乗ります。', ['plain', 'level2-11']),
    '12': ('make', '私たちは家で紙のぼうしを作ります。', ['plain', 'level2-12']),
    '17': ('drinks', '彼女は朝食のときに牛乳を飲みます。', ['action', 0]),
    '20': ('draw', '私は猫を描きます。', ['action', 1]),
    '04': ('wash', 'あなたは昼食の前に手を洗います。', ['action', 2]),
    '22': ('go to', '私は海辺へ行きます。', ['action', 3]),
    '18': ('read', '私は放課後に家で動物の本を読みます。', ['plain', 'level2-07']),
    '26': ('stop', 'あなたは赤信号で止まります。', ['action', 4]),
    '31': ('build', '私たちは雪だるまを作ります。', ['action', 5]),
    '21': ('wear', 'あなたはぼうしをかぶります。', ['action', 6]),
    '29': ('put on', 'あなたはコートを着ます。', ['action', 7]),
    '06': ('busy', '私は今日いそがしいです。', ['action', 8]),
    '08': ('checks', '彼女は朝に自分のかばんを確かめます。', ['plain', 'level2-08']),
    '09': ('give', '私たちは家で彼女に花をあげます。', ['plain', 'level2-09']),
}

# For these scenes the old verb link would introduce a different person or object.
SHORT_BASES = {
    '12': '私たちは紙のぼうしを作ります。',
    '17': '彼女は牛乳を飲みます。',
    '04': 'あなたは手を洗います。',
    '18': '私は動物の本を読みます。',
    '06': '私はいそがしいです。',
    '08': '彼女は自分のかばんを確かめます。',
}


def modal_statements(by_id):
    for key, (verb, ja, art) in BASES.items():
        source = by_id['level2-' + key]
        parts = {role: (word, label) for role, word, label in source['blocks']}
        place, time = parts.get('場所', ()), parts.get('時', ())
        args = dict(theme=source['theme'], subject=parts['S'],
                    predicate=(verb, parts.get('述語', parts.get('述語の残り'))[1]),
                    be='am' if key == '06' else '', obj=parts.get('P1', ()), other=parts.get('P2', ()),
                    frame='recipient-thing' if key == '09' else 'one-parameter', art=art)
        foundation = source['foundationId'] if place or time else None
        if key in SHORT_BASES:
            basic = statement('basic-' + key, ja=SHORT_BASES[key], **args)
            foundation = basic['id']
            yield basic
        full = statement('base-' + key, ja=ja, place=place, time=time, foundation=foundation, **args)
        assert full['en'] == source['base'], key
        yield full


# Restored affirmative examples for questions originally written without a base.
MISSING_BASES = {
    '20': 'You read books at home.', '21': 'You play soccer after school.',
    '22': 'You cleaned your room yesterday.', '23': 'You can make a paper hat.',
    '24': 'You can make a paper hat.', '26': 'You play soccer after school.',
    '29': 'You give her a flower.', '27': 'You can ride a bike.',
    '25': 'You read books at home.', '28': 'You call Grandma on Sundays.',
}


def add_comparisons(examples):
    from .question_families import question_families
    from .question_bases import question_bases
    by_id = {q['id']: q for q in examples}
    for key, base in MISSING_BASES.items():
        by_id['level3-' + key]['base'] = base
    additional = list(modal_statements(by_id))
    additional.extend(question_bases(by_id))
    additional.extend(question_families(by_id))
    for q in additional:
        assert q['id'] not in by_id, q['id']
        by_id[q['id']] = q
        if q['level'] >= 3:
            validate_block_exercise(q)
    # Keep the original starter sequence, including the closing There examples.
    insert = next(i for i, q in enumerate(examples) if q.get('unit') == 'there')
    examples[insert:insert] = [q for q in additional if q['level'] == 1]
    examples.extend(q for q in additional if q['level'] > 1)
    examples.sort(key=lambda q: (q['level'], tuple(UNITS).index(q['unit']) if q['level'] >= 3 else 0))

    lower = defaultdict(list)
    modals = {q['en']: q['practiceBaseId'] for q in additional if q['level'] == 3}
    for q in examples:
        if q['level'] < 3:
            lower[q['en']].append(q)
    for q in examples:
        if q['level'] < 3:
            continue
        # Explicit links are authoritative for changes of viewpoint (I → you).
        options = lower[q['base']]
        base = q.get('practiceBaseId') or q.get('derivedFrom') or modals.get(q['base'])
        if not base and options:
            base = max(options, key=lambda b: (q['theme'] == b['theme'], b['level']))['id']
        if q['id'] in ('location-here-question', 'location-cat-there-question'):
            base = q['foundationId']
        assert by_id[base]['level'] in (1, 2), q['id']
        if q['level'] == 3:
            assert by_id[base]['en'] == q['base'], q['id']
        q['practiceBaseId'] = base
    return additional
