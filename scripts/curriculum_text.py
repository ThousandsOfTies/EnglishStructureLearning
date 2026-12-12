"""Shared bilingual sentence and verb forms for curriculum generation."""
import re

SOURCE_SUBJECTS = [('私は', 'I'), ('姉は', 'My sister'), ('私たちは', 'We')]
THIRD = {'go': 'goes', 'fly': 'flies', 'study': 'studies', 'try': 'tries',
         'carry': 'carries', 'tidy': 'tidies'}
SLOTS = ('S', 'predicate', 'P1', 'P2', 'place', 'time')
IRREGULAR_PAST = dict(zip(
    'go come run swim fly ride sit stand sleep wake eat drink cut read write draw sing hear see feel hold put take give get bring send tell speak meet teach choose make build wear buy pay keep find'.split(),
    'went came ran swam flew rode sat stood slept woke ate drank cut read wrote drew sang heard saw felt held put took gave got brought sent told spoke met taught chose made built wore bought paid kept found'.split()))


def slot(ja='', en=''):
    return {'ja': ja, 'en': en}


def third(verb):
    if verb.endswith('y') and verb[-2] not in 'aeiou':
        return verb[:-1] + 'ies'
    return verb + ('es' if verb.endswith(('s', 'sh', 'ch', 'x', 'o')) else 's')


def present_be(subject):
    if subject == 'I':
        return 'am'
    return 'are' if subject in {'You', 'We', 'They'} else 'is'


def past(verb):
    if verb in IRREGULAR_PAST:
        return IRREGULAR_PAST[verb]
    if verb == 'stop':
        return 'stopped'
    if verb.endswith('e'):
        return verb + 'd'
    if verb.endswith('y') and verb[-2] not in 'aeiou':
        return verb[:-1] + 'ied'
    return verb + 'ed'


def ing(verb):
    if verb in {'run', 'swim', 'sit', 'stop', 'get', 'put', 'cut'}:
        return verb + verb[-1] + 'ing'
    if verb.endswith('e') and not verb.endswith('ee'):
        return verb[:-1] + 'ing'
    return verb + 'ing'


def ja_ongoing(text):
    if text.endswith('ています'):
        return text
    for ending, replacement in [
        ('持ってきます', '持ってきています'), ('やってみます', '試しています'),
        ('歩いていきます', '歩いて進んでいます'),
        ('しまっておきます', 'しまっています'), ('ついていきます', 'ついて行っています'),
        ('行きます', '行っています'), ('いきます', 'いっています'),
        ('来ます', '来ています'), ('起きます', '起きています'),
        ('ぎます', 'いでいます'), ('きます', 'いています'),
        ('びます', 'んでいます'), ('みます', 'んでいます'),
        ('ります', 'っています'), ('ちます', 'っています'),
        ('います', 'っています'), ('します', 'しています'), ('ます', 'ています'),
    ]:
        if text.endswith(ending):
            return text[:-len(ending)] + replacement
    raise ValueError(f'No ongoing form: {text}')


def japanese_parameters(frame):
    if frame in {'object-location', 'object-companion', 'object-purpose', 'object-method'}:
        return ('P2', 'P1')
    return ('P1', 'P2')


def japanese_sentence(values, frame, *, lead='', question=False, **replacements):
    subject = replacements.get('S', values['S']['ja'])
    parts = (replacements.get(role, values[role]['ja'])
             for role in ('time', 'place', *japanese_parameters(frame), 'predicate'))
    return ''.join((subject, lead, *parts, 'か' if question else '', '。'))


def source_pair(text):
    ja, en = text.split('=', 1)
    return ('', '') if ja == '~' else (ja, en)


def third_person(verb):
    if verb in THIRD:
        return THIRD[verb]
    return verb + ('es' if verb.endswith(('s', 'sh', 'ch', 'x', 'o')) else 's')


def has_second_person(sentence):
    return re.search(r'\b(?:you|your|yours|yourself|yourselves)\b', sentence, re.IGNORECASE) is not None
