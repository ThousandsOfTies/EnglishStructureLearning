"""Derive, order, and validate advanced block exercises."""
import json
from collections import defaultdict
from dataclasses import dataclass

from advanced_variants import complements, derive
from construction_settings import UNITS

from .cards import japanese_card_label
from .validation import validate_block_exercise


@dataclass
class AdvancedExercises:
    modifiers: list[dict]
    ordered: list[dict]
    modal_meanings: dict[str, str]
    extra_modifier_choices: dict[str, dict[str, str]]


def derive_advanced_scenes(rows, data_dir):
    authored = json.loads((data_dir / 'advanced-examples.json').read_text(encoding='utf-8'))
    # The input still uses the level numbers from the three-level curriculum.
    modifiers, ordered = authored['level2'], authored['level3']
    modal_meanings = authored['level2ModalMeanings']
    replacements = authored.get('derivedReplacements', {})
    derived_modifiers, derived_ordered = derive(
        rows, modal_meanings, modifiers + ordered + list(replacements.values()),
    )
    # Replace individual awkward examples after selection, so revising one scene
    # does not reshuffle the other illustrated exercises.
    assert replacements.keys() <= {q['id'] for q in derived_modifiers + derived_ordered}, 'Unknown derived exercise replacement'
    # Select variants first so retiring a scene does not reshuffle unrelated lessons.
    retired = {q['id'] for q in rows if q.get('contrastFamily') == 'build-bring-3'}
    rows = [q for q in rows if q['id'] not in retired]
    derived_modifiers = [q for q in derived_modifiers if q.get('derivedFrom') not in retired]
    # Retire only the location question, keeping the affirmative scene and other variants.
    retired_where = {
        'level3-where-do-rest-3',
        'level3-where-do-speak-2',
        'level3-where-did-sleep-2-past',
        'level3-where-did-answer-2-past',
        'level3-where-ing-climb-2-ongoing',
    }
    derived_ordered = [q for q in derived_ordered if q.get('derivedFrom') not in retired and q['id'] not in retired_where]
    modifiers += [replacements.get(q['id'], q) for q in derived_modifiers]
    ordered += [replacements.get(q['id'], q) for q in derived_ordered]
    return rows, AdvancedExercises(modifiers, ordered, modal_meanings, authored['level2ExtraChoices'])


def add_has_exercises(scenes, advanced):
    # Use only experiential readings, not results such as "has gone".
    for key in ('ride-3', 'swim-3', 'fly-1', 'climb-1', 'dance-3',
                'speak-3', 'play-2', 'learn-1', 'swim-2', 'taste-2'):
        q = scenes[f'build-{key}-experience']
        slots = q['slots']
        subject, predicate = slots['S'], slots['predicate']
        assert slots['support']['en'] == 'has' and subject['en'] in ('He', 'She')
        start, suffix, _ = q['ja'].partition('ことがあり、今もその経験をもっています。')
        assert suffix, q['id']
        common = dict(theme=q['theme'], derivedFrom=q['id'], base=q['en'])
        tail = [['述語', predicate['en'], predicate['ja']], *complements(q)]
        for ask in (False, True):
            if ask:
                blocks = [['support', 'Has', 'もっている'], ['S', subject['en'].lower(), subject['ja']],
                          ['頻度', 'ever', '今までに'], *tail]
                item = dict(id=f'level3-q-has-{key}-experience', level=3, unit='whether',
                            focus='かどうか＋Has', ja=start + 'ことがありますか。',
                            question=dict(token='whether', spoken=False, target='truth'))
            else:
                blocks = [['S', subject['en'], subject['ja']], ['否定', 'has not', 'もっていない'], *tail]
                item = dict(id=f'level2-has-not-{key}-experience', level=2, unit='not-experience',
                            focus='has not：したことがない', ja=start + 'ことが一度もありません。')
            en = ' '.join(word for _, word, _ in blocks) + ('?' if ask else '.')
            target = advanced.ordered if ask else advanced.modifiers
            target.append(dict(**common, **item, blocks=blocks, en=en))


def modifier_unit(q):
    roles = {role: en for role, en, _ in q['blocks']}
    if '頻度' in roles:
        return 'frequency'
    if q['blocks'][1][0] == '助動詞':
        return 'degree'
    negation = roles.get('否定', '')
    if negation in {'do not', 'does not'}:
        return 'not-routine'
    if negation == 'did not':
        return 'not-past'
    if negation in {'have not', 'has not'}:
        return 'not-experience'
    return 'not-ongoing' if roles.get('述語', '').endswith('ing') else 'not-state'


def build_modifier_choices(modifiers, meanings, extra_choices):
    choices = {}

    def label(role, english, japanese):
        if role in {'助動詞', '助動詞＋否定'}:
            return f'{japanese}（{meanings[english]}）'
        return japanese

    for q in modifiers:
        q['blocks'] = [[role, en, label(role, en, ja)] for role, en, ja in q['blocks']]
        for role, en, ja in q['blocks']:
            choices.setdefault(role, {}).setdefault(en, ja)
    for role, alternatives in extra_choices.items():
        for en, ja in alternatives.items():
            choices.setdefault(role, {}).setdefault(en, label(role, en, japanese_card_label(role, en, ja)))
    return choices


def prepare_modifiers(rows, modifiers, modal_meanings, extra_choices):
    modal_order = ('might', 'can', 'should', 'must')
    for q in modifiers:
        q.setdefault('unit', modifier_unit(q))
    choices = build_modifier_choices(modifiers, modal_meanings, extra_choices)
    modal_labels = choices['助動詞']
    choices['助動詞'] = {word: modal_labels[word] for word in modal_order}
    scenes = defaultdict(list)
    other_units = []
    for q in modifiers:
        if q['unit'] == 'degree':
            scenes[q['base']].append(q)
        else:
            other_units.append(q)

    comparisons = []
    singles = defaultdict(list)
    for lessons in scenes.values():
        if len(lessons) > 1:
            comparisons.extend(sorted(lessons, key=lambda q: modal_order.index(q['blocks'][1][1])))
        else:
            q = lessons[0]
            singles[q['blocks'][1][1]].append(q)
    # Space each modal's standalone scenes across the remainder of the unit.
    standalone = sorted((i / len(singles[word]), rank, q)
                        for rank, word in enumerate(modal_order)
                        for i, q in enumerate(singles[word]))
    modifiers[:] = comparisons + [q for _, _, q in standalone] + other_units
    # Picture menus share the bilingual scene vocabulary across all levels.
    for q in rows:
        for role, menu in [('P1', 'P1'), ('P2', 'P2'), ('place', '場所'), ('time', '時')]:
            part = q['slots'][role]
            if part['en']:
                choices[menu].setdefault(part['en'], part['ja'])
    return choices


def prepare_advanced_exercises(modifiers, ordered):
    for q in ordered:
        q.setdefault('unit', q['question']['token'] if q.get('question') else 'there')
    for exercises in (modifiers, ordered):
        exercises.sort(key=lambda q: tuple(UNITS).index(q['unit']))
    silent_question = {'token': 'whether', 'meaning': 'かどうか', 'spoken': False, 'written': False}
    # Authored and derived blocks still carry their original level until assembly.
    for authored_level, examples in ((2, modifiers), (3, ordered)):
        assert examples
        for q in examples:
            assert q['level'] == authored_level and q['ja'] and q['focus']
            question = q.get('question')
            if question and not question['spoken']:
                q['blocks'].insert(0, ['question-marker', '', silent_question['meaning']])
            validate_block_exercise(q)
    return silent_question
