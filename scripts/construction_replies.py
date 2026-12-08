"""Answers from the listener's point of view for the illustrated direct questions."""
import re

# Some source statements omit the very information the question asks for.
ANSWERS = {
    'level3-24': 'I can make a paper hat.', 'level3-26': 'I play soccer after school.',
    'level3-29': 'I give her a flower.', 'level3-27': 'My sister can ride a bike.',
    'level3-25': 'I read books at home.', 'level3-28': 'I call Grandma on Sundays.',
    'level3-50': 'They listen to jazz.', 'level3-53': 'The blue one is mine.',
    'level3-58': 'The girl in purple can play the piano.',
    'level3-59': 'Because my hands are dirty.', 'level3-60': 'Because she wants to cut paper.',
    'level3-61': 'Because he wanted to borrow a book.', 'level3-62': 'Because it is cold outside.',
    'level3-63': 'Because she went to bed late.',
    'level3-69': 'You can help me carry these books.',
    'level3-70': 'It is about the size of a wolf.', 'level3-71': 'It is six meters tall.',
    'level3-72': 'It weighs two kilos.', 'level3-74': 'I have six books at home.',
    'level3-75': 'She wants five stickers.',
    'level3-two-when-must-be-adjective-5': 'They must be ready by nine.',
    'level3-two-why-must-be-adjective-3': 'Because other people are reading.',
    'level3-two-where-must-be-adjective-3': 'We must be quiet in the library.',
    'level3-two-who-must-be-adjective-3': 'We must be quiet in the library.',
    'level3-two-who-can-always-be-adjective-1': 'She can always be happy at home.',
}


def reply(q):
    if q['question']['token'] == 'whether':
        subject = next(en for role, en, _ in q['blocks'] if role == 'S')
        auxiliary = q['en'].split()[0].lower()
        if subject == 'you':
            subject = 'I'
            auxiliary = {'are': 'am', 'were': 'was'}.get(auxiliary, auxiliary)
        return f'Yes, {subject} {auxiliary}.'
    if q['id'] in ANSWERS:
        return ANSWERS[q['id']]
    if 'reply' in q:
        return q['reply']
    base = q['base']
    # Subjects and object pronouns switch at different positions.
    base = re.sub(r'\bYou are\b', 'I am', base)
    base = re.sub(r'\bYou were\b', 'I was', base)
    base = re.sub(r'^You ', 'I ', base)
    base = re.sub(r'\byou (?=got|fell)', 'I ', base)
    base = re.sub(r'\b(your|you|me)\b', lambda m: {'your':'my', 'you':'me', 'me':'you'}[m[0]], base)
    if q['id'].startswith('level3-what-can-'):
        base = base.replace('I ', 'I can ', 1)
    return base
