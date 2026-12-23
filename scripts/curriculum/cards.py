"""Prepare the Japanese card labels and the card order shown with each prompt."""
import re

from advanced_variants import card
from curriculum_text import japanese_parameters, past, third

from . import PRACTICE_SLOTS


# The full sentence can use する or describe a continuing state. The card
# names the action and follows the form of the English predicate.
SIMPLE_PREDICATE_LABELS = {
    'play': {'する': '遊ぶ'}, 'ask': {'する': 'たずねる'}, 'make': {'する': 'させる'},
    'live': {'住んでいる': '住む'}, 'wear': {'かぶっている': 'かぶる', '着ている': '着る'},
}
PREDICATE_LABELS = {form: labels for verb, labels in SIMPLE_PREDICATE_LABELS.items()
                    for form in (verb, third(verb), past(verb))}
PREDICATE_LABELS.update({
    'playing': {'している': '遊んでいる'}, 'asking': {'している': 'たずねている'},
    'making': {'している': 'させている'}, 'coming': {'来る途中': '来ている'},
})

# In "talk with | Mom" the second card is just お母さん. In "bread | with Mom"
# the preposition belongs to the second card, so its label is お母さんと.
PREPOSITION_PREFIXES = ('after ', 'at ', 'before ', 'by ', 'for ', 'from ', 'in ', 'inside ', 'into ',
                        'near ', 'next to ', 'on ', 'over ', 'through ', 'to ', 'under ', 'with ')


def japanese_card_label(role, english, japanese):
    word = english.lower().partition(' ')[0]
    if role in {'predicate', '述語', '述語の残り'}:
        if english.lower() in ('walk through', 'walks through', 'walked through'):
            return '歩いて通る'
        if english.lower() == 'walking through':
            return '歩いて通っている'
        label = card(japanese) if japanese.endswith(('ます', 'です')) else japanese
        return PREDICATE_LABELS.get(word, {}).get(label, label)
    if role == 'S':
        return re.sub(r'[はが]$', '', japanese)
    if role in {'P1', 'P2'} and not english.lower().startswith(PREPOSITION_PREFIXES):
        if role == 'P2' and english == 'together':
            return japanese
        if role == 'P2' and english in {'singing', 'barking'}:
            return re.sub(r'の[をが]$', '', japanese)
        if english == 'happy' and japanese == 'うれしい気持ちに':
            return 'うれしい'
        return re.sub(r'(?:に合わせて|まで|[をにがとの])$', '', japanese)
    if role in {'place', '場所'}:
        if word in {'here', 'outside'}:
            return japanese.removesuffix('で')
        return japanese.removesuffix('は').removesuffix('を')
    if role == '頻度' and word == 'ever':
        return japanese.removesuffix('に')
    return japanese


def japanese_card_order(q, frame):
    """Place the original card roles along the written Japanese prompt, including silent cards."""
    if q['practiceFormat'] == 'slots':
        roles = [r for r in PRACTICE_SLOTS if q['slots'][r]['ja']]
    else:
        roles = [r for r, _, _ in q['blocks']]
    # A raised question phrase returns to its Japanese position as a whole:
    # e.g. the two cards for "Which book" both occupy the object position.
    positions = {
        'time': '時', 'place': '場所', 'reason': '理由', 'method': '方法', 'frequency': '頻度',
        'predicate': '述語', '述語の残り': '述語', 'いるもの': 'P1',
        'be': '助述部', 'support': '助述部', '疑問の支え': '助述部', '否定': '助述部',
        '助動詞＋否定': '助動詞',
    }
    phrases = q.get('japanesePattern')
    pattern = phrases.split() if phrases else [
        'S', '理由', '頻度', '時', '場所', '方法', *japanese_parameters(frame), '述語', '助述部', '助動詞',
    ]
    pattern = ['there', *pattern, 'question-marker']

    def position(role):
        if role.startswith('疑問主部'):
            role = q['question']['target']
        phrase = positions.get(role, role)
        if phrase not in pattern:
            raise ValueError(f"{q['id']}: {role} is missing from the Japanese card order {pattern}")
        return pattern.index(phrase)

    assert len(set(roles)) == len(roles) and len(set(pattern)) == len(pattern), q['id']
    return ' '.join(sorted(roles, key=position))


def prepare_card_labels(rows, block_exercises):
    # Derivation uses the particles in the full Japanese sentence. Convert to
    # stand-alone cards only after every exercise and its translation exist.
    by_id = {q['id']: q for q in rows}
    for q in rows:
        for role, part in q['slots'].items():
            if role == 'predicate' and q['meaning'] == 'experience':
                continue
            part['ja'] = japanese_card_label(role, part['en'], part['ja'])

    # During practice use the same action as in the present and past. Save the
    # authored participle (including irregular forms) for bilingual feedback.
    for q in rows:
        if q['meaning'] == 'experience':
            predicate = q['slots']['predicate']
            q['participleJa'] = predicate['ja']
            predicate['ja'] = by_id[q['contrastFamily']]['slots']['predicate']['ja']
    for q in block_exercises:
        q['blocks'] = [[role, en, japanese_card_label(role, en, ja)] for role, en, ja in q['blocks']]
        source = by_id.get(q.get('derivedFrom'))
        if source and source['meaning'] == 'experience':
            predicate = next(block for block in q['blocks'] if block[0] == '述語')
            q['participleJa'] = source['participleJa']
            predicate[2] = source['slots']['predicate']['ja']
