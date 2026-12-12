"""Represent tense on the predicate cards and add present-perfect comparisons."""
import re

from curriculum_text import slot
from present_perfect import present_perfect

BE_FORMS = {'am', 'is', 'are', 'was', 'were', 'be', 'being', 'been'}


def set_predicate_support(q, predicate_labels):
    values = q['slots']
    english = values['predicate']['en']
    be, _, rest = english.partition(' ')
    if q['meaning'] == 'experience':
        assert be == 'have' and values['predicate']['ja'].endswith('ことがある'), q['id']
        values['support'] = slot('もっている', be)
        participle = values['predicate']['ja'].removesuffix('ことがある')
        if q['contrastFamily'] == 'tense-flowers':
            participle = '水やりした'
        values['predicate'] = slot(participle, rest)
        return
    if be not in BE_FORMS:
        if q['meaning'] == 'past':
            values['support'] = slot('した')
            values['predicate'] = slot(predicate_labels[q['contrastFamily']], english)
        else:
            values['support'] = slot('する')
        return

    japanese = values['predicate']['ja']
    if q['meaning'] == 'ongoing':
        support = 'である'
        rest_ja = re.sub(r'います$', 'いる', japanese.removesuffix('です'))
        assert rest_ja.endswith(('いる', '途中')), q['id']
    elif q['meaning'] == 'past':
        support = 'であった'
        rest_ja = re.sub(r'かったです$', 'い', japanese).removesuffix('でした')
    else:
        support, rest_ja = 'である', japanese.removesuffix('です')

    assert rest and rest_ja and (q['meaning'] == 'ongoing' or rest_ja != japanese), q['id']
    values['support'] = slot(support, be)
    values['predicate'] = slot(rest_ja, rest)


def add_tense_comparisons(rows, scenes_by_id):
    # Add comparisons after selecting derived exercises to preserve their source population.
    tense_comparisons = []
    for q in rows:
        tense_comparisons.append(q)
        if q['meaning'] == 'past' and q['group'] != 'tense-pictures':
            tense_comparisons.append(present_perfect(scenes_by_id[q['contrastFamily']], q))
    return tense_comparisons
