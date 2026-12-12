"""Check the inputs and the assembled construction curriculum."""
from curriculum_text import SLOTS as SOURCE_SLOTS, slot


def validate_source_scenes(rows, groups):
    assert len(groups) == 100 and len(rows) == 300
    assert len({q['en'] for q in rows}) == len(rows)
    assert len({q['id'] for q in rows}) == len(rows)
    for q in rows:
        assert q['slots']['S']['en'] and q['slots']['predicate']['en']
        assert all(bool(p['ja']) == bool(p['en']) for p in q['slots'].values()), q['id']
        assert q['en'] == ' '.join(q['slots'][k]['en'] for k in SOURCE_SLOTS if q['slots'][k]['en']) + '.'
        assert q['slots']['time']['en'] not in {'slowly', 'carefully'}
        if q['group'].startswith('be-'):
            assert q['slots']['P1'] == q['slots']['P2'] == slot()


def validate_block_exercise(q):
    question = q.get('question')
    punctuation = '?' if question else '.'
    assert ' '.join(text for _, text, _ in q['blocks'] if text) + punctuation == q['en'], q['id']
    japanese_parts = [japanese for _, _, japanese in q['blocks']]
    assert all(japanese_parts) and len(set(japanese_parts)) == len(japanese_parts), q['id']
    if question:
        assert question['spoken'] == (question['token'] != 'whether'), q['id']
        assert 'whether' not in q['en'].lower()


def validate_curriculum_examples(examples, themes):
    theme_ids = {theme['id'] for theme in themes}
    assert len(examples) == len({q['id'] for q in examples})
    for q in examples:
        assert q['theme'] in theme_ids, q['id']
