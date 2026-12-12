"""Build the curriculum with the English sentence parts used in practice.

This is a learning representation, not a claim that its slots are traditional
syntactic constituents. Empty slots are meaningful and remain empty.
"""
import json
from pathlib import Path

from construction_settings import UNITS
from curriculum.advanced import derive_advanced_scenes, prepare_advanced_exercises, prepare_modifiers
from curriculum.cards import japanese_card_order, prepare_card_labels
from curriculum.comparisons import add_comparisons
from curriculum.foundation import foundation_lessons, link_foundations, location_forms
from curriculum.guides import write_lesson_guides
from curriculum.source import build_source_scenes
from curriculum.tense import add_tense_comparisons
from curriculum.validation import validate_curriculum_examples

ROOT = Path(__file__).resolve().parents[1]


def assemble_levels(rows, groups, modifiers, ordered, data_dir):
    intro = foundation_lessons(rows, data_dir)
    for q in rows:
        q.update(level=2, practiceFormat='slots')
    for q in modifiers:
        q.update(level=3, practiceFormat='modifiers')
    there = []
    questions = []
    for q in ordered:
        q['practiceFormat'] = 'ordered'
        if q['unit'] == 'there':
            q['level'] = 2 if q['en'].startswith('There was ') else 1
            there.append(q)
        else:
            q['level'] = 4
            q.pop('reply', None)
            questions.append(q)
    location_past, location_negative, location_questions = location_forms(intro)
    groups.append(dict(key='be-location', label='be＋場所', ja='どこにいる・ある'))
    for q in intro:
        if q['id'] in ('intro-flower', 'intro-flower-she-us', 'intro-flower-we-him', 'intro-flower-he-us'):
            q['listeningFamily'] = 'give-flower'
    rows += location_past
    modifiers += location_negative
    questions += location_questions
    for lessons in (modifiers, questions):
        lessons.sort(key=lambda q: tuple(UNITS).index(q['unit']))
    all_examples = (intro + [q for q in there if q['level'] == 1] + rows +
                    [q for q in there if q['level'] == 2] + modifiers + questions)
    return all_examples, there


def build_examples():
    data_dir = ROOT / 'data'
    rows, groups, themes = build_source_scenes(data_dir)
    rows, advanced = derive_advanced_scenes(rows, data_dir)
    scenes_by_id = {q['id']: q for q in rows}
    rows = add_tense_comparisons(rows, scenes_by_id)
    prepare_card_labels(rows, advanced.modifiers + advanced.ordered)
    modifier_choices = prepare_modifiers(
        rows, advanced.modifiers, advanced.modal_meanings, advanced.extra_modifier_choices,
    )
    silent_question = prepare_advanced_exercises(advanced.modifiers, advanced.ordered)
    all_examples, there = assemble_levels(rows, groups, advanced.modifiers, advanced.ordered, data_dir)
    link_foundations(all_examples, data_dir)
    for q in add_comparisons(all_examples):
        if q['level'] == 2:
            rows.append(q)
        elif q['level'] == 3:
            for role, word, label in q['blocks']:
                modifier_choices.setdefault(role, {}).setdefault(word, label)
    for q in rows:
        if q['group'] == 'pronouns-independent':
            predicate = q['slots']['predicate']
            modifier_choices['述語'].setdefault(predicate['en'], predicate['ja'])
    validate_curriculum_examples(all_examples, themes)
    for q in all_examples:
        source = scenes_by_id[q['derivedFrom']] if 'derivedFrom' in q else q
        q['japaneseOrder'] = japanese_card_order(q, source.get('frame'))
        q.pop('japanesePattern', None)

    result = {
        'edition': 'original-six-slots-v2',
        'status': 'draft-for-content-review',
        'audience': '10歳ごろ。基本の単語で英文を組み立てる練習。',
        'roles': {'S': 'だれ・何が', 'support': '助述部', 'predicate': 'どうする・どんな・何である',
                  'P1': '述語につなぐ一つ目', 'P2': '述語につなぐ二つ目',
                  'place': '場所', 'time': '時'},
        'rules': [
            '使わない欄は空欄にする。',
            'go to / look at / listen to などは、つなぎ方まで述語に含める。',
            '一般動詞の助述部は現在の「する」と過去の「した」。過去の肯定文では ate など、述語に過去形を使う。',
            '全レベルの日本語の動詞カードは現在・過去とも辞書形。進行形は「食べている」、現在完了は「もっている（have / has）」＋「食べた（過去分詞）」の形にする。',
            '主語と対象のカードでは日本語の文をつなぐ助詞を外す。with Mom の「お母さんと」のように、同じカードの英語が表す関係は残す。',
            '状態や進行形の be は「である」、過去の状態は「であった」を助述部に置く。「食べている」などは述語に入れる。',
            'PはParameter。P1・P2の役割は述語の部品ごとに決まる。',
            '場所は動作や状態の舞台。移動先・置き先・滞在先など、述語が表す意味を補う場所はP1・P2に入れる。',
            '場所・時は基本として文の後ろ。ほかの自然な語順を誤りとはしない。',
            '述語は主語に合わせた形で渡す。三単現やbeの活用を推測させない。',
            '動作の現在形は「いつもの動き」。今している動作はbe＋動作ingという「今の状態」で扱う。',
            'like・want・needなどは現在形で状態を表す。何でも進行形に変えない。',
            '同じ場面で過去形の次に現在完了を置く。過去から今につながる結果・経験・状態を表す。',
        ],
        'levels': [
            {'id': 1, 'label': 'レベル1：基本形の骨組み', 'modals': False, 'negation': False, 'frequency': False, 'questions': False},
            {'id': 2, 'label': 'レベル2：時と場面を加える', 'modals': False, 'negation': False, 'frequency': False, 'questions': False},
            {'id': 3, 'label': 'レベル3：助動詞・否定・頻度', 'modals': True, 'negation': True, 'frequency': True, 'questions': False},
            {'id': 4, 'label': 'レベル4：疑問文と倒置', 'modals': True, 'negation': True, 'frequency': True, 'questions': True},
        ],
        'silentQuestionWord': silent_question,
        'level2Choices': modifier_choices,  # Historical key for the level 3 menus.
        'units': UNITS,
        'counts': {**{f'level{n}': sum(q['level'] == n for q in all_examples) for n in range(1, 5)}, 'total': len(all_examples),
                   'core': sum(q['meaning'] in ('routine', 'state') and not q.get('pronounFocus') for q in rows),
                   'pronounPractice': sum(bool(q.get('pronounFocus')) for q in rows),
                   'ongoing': sum(q['meaning'] == 'ongoing' and not q.get('pronounFocus') for q in rows),
                   'past': sum(q['meaning'] == 'past' for q in rows),
                   'presentPerfect': sum(q['meaning'] == 'experience' for q in rows)},
        'themes': themes, 'groups': groups, 'examples': all_examples,
    }
    (data_dir / 'construction-examples.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    modifiers = [q for q in all_examples if q['level'] == 3]
    questions = [q for q in all_examples if q['level'] == 4]
    write_lesson_guides(ROOT / 'docs', result, rows, there, modifiers, questions)
    print(json.dumps(result['counts'], ensure_ascii=False))


if __name__ == '__main__':
    build_examples()
