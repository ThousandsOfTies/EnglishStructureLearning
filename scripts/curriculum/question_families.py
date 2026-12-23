"""Natural question families, paired with playable statements and illustration panels."""
from construction_settings import UNITS
from .comparisons import statement


def question(key, source, token, target, ja, blocks, art, *, second=None, note=None):
    name = dict(predicate='述語', reason='理由', time='時', place='場所', frequency='頻度').get(target, target)
    parts = [['疑問主部＝' + name, token.capitalize(), UNITS[token]]]
    if second:
        parts.append(['疑問主部２', *second])
    parts.extend(blocks)
    q = dict(id='ask-' + key, level=4, practiceFormat='ordered', unit=token, theme=source['theme'],
             foundationId=source.get('foundationId', source['id']), practiceBaseId=source['id'],
             base=source['en'], focus=token + '・' + UNITS[token], ja=ja, blocks=parts,
             en=' '.join(word for _, word, _ in parts if word) + '?',
             question=dict(token=token, target=target, spoken=True), scene={'art': art})
    if note:
        q['note'] = note
    return q


def subject_card(base):
    subject = base['slots']['S']
    return ['S', subject['en'] if subject['en'] == 'I' else subject['en'].lower(), subject['ja']]


def be_question(key, source, token, ja, art, second=None):
    return question(key, source, token, 'predicate', ja,
                    [['be', source['slots']['support']['en'], 'である'], subject_card(source)],
                    art, second=second)


# In this curriculum a place, price or date completing "is" is a predicate.
OBJECTS = [('ball', 'ボール'), ('book', '本'), ('cup', 'カップ'), ('umbrella', 'かさ'),
           ('bag', 'かばん'), ('cap', 'ぼうし'), ('pencil', 'えんぴつ'), ('toy car', 'おもちゃの車'),
           ('watch', '腕時計'), ('shoe', 'くつ'), ('ruler', '定規'), ('scarf', 'マフラー')]
COLORS = [('red', '赤'), ('blue', '青'), ('yellow', '黄色'), ('green', '緑')]
PLACES = [('on the chair', 'いすの上に'), ('on the desk', '机の上に'), ('under the desk', '机の下に')]
FAR_OWNERS = {'cup', 'umbrella', 'cap', 'toy car', 'shoe'}
FAR_PRICES = {'book', 'bag', 'cap'}
PRICE_SUBJECTS = {
    word: {'near': ('This ' + word, 'この' + noun), 'far': ('That ' + word, 'あの' + noun)}
    for word, noun in OBJECTS[:6]
}


def shared_object_pair(base, asked, *, existing=False):
    """In these pictures, both children know which object 'the' refers to."""
    for q in (base, asked):
        q['scene'].update(speaker='星の髪飾りの女の子', listener='青い服の男の子')
    if not existing:
        yield base
    yield asked


def object_questions(by_id):
    for i, (word, noun) in enumerate(OBJECTS):
        theme = 'theme-clean'
        key = word.replace(' ', '-')
        subject = ('The ' + word, noun)
        tile = 2 * i + i % 2
        if i == 0:
            base = by_id['intro-ball-chair']
            base['scene']['art'] = ['location', tile, 0]
        else:
            pos = PLACES[i % 3]
            base = statement('location-' + key, theme, f'{noun}は{pos[1]}あります。', subject, pos,
                             ['location', tile, i % 3], be='is')
        where = be_question('where-' + key, base, 'where', f'{noun}はどこにありますか。', ['where', tile])
        yield from shared_object_pair(base, where, existing=i == 0)
        if i < 2:
            pointer = ('This', 'これ') if i == 0 else ('That', 'あれ')
            base = statement('name-' + key, theme, f'{pointer[1]}は{noun}です。', pointer, ('a ' + word, noun),
                             ['name', tile, i], be='is')
            yield base
            yield be_question('name-' + key, base, 'what', f'{pointer[1]}は何ですか。', ['name?', tile, i])
        if 2 <= i < 8:
            color, color_label = COLORS[(0 if i < 6 else 2) + i % 2]
            base = statement('color-' + key, theme, f'{noun}は{color_label}です。', subject,
                             (color, color_label), ['color', tile], be='is')
            asked = be_question('color-' + key, base, 'what', f'{noun}は何色ですか。', ['color?', tile], ('color', '色'))
            yield from shared_object_pair(base, asked)
        if i < 10:
            pointer = ('That', 'あれ') if word in FAR_OWNERS else ('This', 'これ')
            if word == 'bag':
                base = by_id['intro-your-bag']
            else:
                base = statement('owner-' + key, theme, f'{pointer[1]}はあなたの{noun}です。', pointer,
                                 ('your ' + word, 'あなたの' + noun), ['owner', tile], be='is')
                yield base
            owner = be_question('owner-' + key, base, 'whose', f'{pointer[1]}はだれの{noun}ですか。',
                                ['owner?', tile], (word, noun))
            owner['theme'] = theme
            yield owner
        if word in PRICE_SUBJECTS:
            price, amount = [('three hundred', 300), ('five hundred', 500), ('two hundred', 200),
                             ('eight hundred', 800), ('two thousand', 2000), ('six hundred', 600)][i]
            spec = PRICE_SUBJECTS[word]['far' if word in FAR_PRICES else 'near']
            base = statement('price-' + key, theme, f'{spec[1]}は{amount}円です。', spec,
                             (price + ' yen', f'{amount}円'), ['price', tile, amount], be='is')
            yield base
            yield be_question('price-' + key, base, 'how', f'{spec[1]}はいくらですか。',
                              ['price?', tile], ('much', 'いくら'))
        if i >= 6:
            length, cm = [('fifteen', 15), ('ten', 10), ('twenty', 20), ('eighteen', 18),
                          ('thirty', 30), ('ninety', 90)][i-6]
            base = statement('length-' + key, theme, f'{noun}の長さは{cm}センチです。', subject,
                             (length + ' centimeters long', f'長さ{cm}センチ'), ['length', tile, cm], be='is')
            asked = be_question('length-' + key, base, 'how', f'{noun}の長さはどれくらいですか。',
                                ['length?', tile], ('long', '長い'))
            yield from shared_object_pair(base, asked)


EVENTS = [
    ('Your birthday', 'あなたの誕生日', 'June first', '6月1日', 'Your birthday party', 'あなたの誕生日会', 'two', 2),
    ('Sports day', '運動会', 'May fifth', '5月5日', 'The race', 'かけっこ', 'ten', 10),
    ('The school trip', '遠足', 'April tenth', '4月10日', 'The bus ride', 'バスに乗る時間', 'eight', 8),
    ('The concert', '音楽会', 'July third', '7月3日', 'The concert', '音楽会', 'four', 4),
    ('The soccer game', 'サッカーの試合', 'October second', '10月2日', 'The soccer game', 'サッカーの試合', 'three', 3),
    ('The festival', 'お祭り', 'August eighth', '8月8日', 'The festival', 'お祭り', 'six', 6),
]
# The date question supplies the scene for both questions and both statements.
EVENT_OVERVIEWS = {
    'ask-date-2': 'event-school-trip',
    'ask-date-3': 'event-concert',
    'ask-date-4': 'event-soccer',
    'ask-date-5': 'event-festival',
}
LANDMARKS = [
    ('school', '学校', 'one kilometer', 1), ('park', '公園', 'two kilometers', 2),
    ('library', '図書館', 'three kilometers', 3), ('station', '駅', 'four kilometers', 4),
    ('beach', '海辺', 'five kilometers', 5), ('supermarket', 'スーパー', 'six kilometers', 6),
]


def events_and_distances():
    for i, (s, ja, day, date, name, event, time, hour) in enumerate(EVENTS):
        key = 'date-' + str(i)
        # All four cards share the same event. The calendar shows the date or time.
        event_image = 'ask-' + key
        if event_image in EVENT_OVERVIEWS:
            picture = ['single', EVENT_OVERVIEWS[event_image]]
        else:
            picture = ['single', 'birthday-portrait'] if i == 0 else ['event', i+10]
        base = statement(key, 'theme-read', f'{ja}は{date}です。', (s, ja), ('on ' + day, date),
                         ['date', event_image, date], be='is')
        yield base
        yield be_question(key, base, 'when', f'{ja}はいつですか。', picture)
        key = 'clock-' + str(i)
        base = statement(key, 'theme-read', f'{event}は{hour}時です。', (name, event), ('at ' + time, f'{hour}時'),
                         ['clock', event_image, hour], be='is')
        yield base
        yield be_question(key, base, 'what', f'{event}は何時ですか。', ['clock?', event_image], ('time', '時刻'))
    for i, (noun, ja, distance, km) in enumerate(LANDMARKS):
        base = statement('distance-' + noun, 'theme-go', f'{ja}はここから{km}キロです。',
                         ('The ' + noun, ja), (distance + ' from here', f'ここから{km}キロ'),
                         ['distance', i+8, km], be='is')
        yield base
        yield question('distance-' + noun, base, 'how', 'predicate', f'ここから{ja}までどれくらいの距離ですか。',
                       [['be', 'is', 'である'], subject_card(base), ['場所', 'from here', 'ここから']],
                       ['distance?', i+8], second=('far', '遠い'))

# Each illustration covers both a regular action and the same action yesterday.
# The frame carries the tense. Only the other participant is hidden.
CONTACTS = [
    ('call-1', 'call', 'おばあちゃんに', 'だれに'),
    ('help-2', 'help', '友だちを', 'だれを'),
    ('meet-3', 'meet', 'おばあちゃんに', 'だれに'),
    ('thank-3', 'thank', '友だちに', 'だれに'),
    ('follow-1', 'follow', '先生に', 'だれに'),
    ('show-2', 'show', '友だちに', 'だれに'),
    ('ask-2', 'ask', 'お父さんに', 'だれに'),
    ('invite-2', 'invite', '友だちを', 'だれを'),
    ('teach-3', 'teach', '彼女に', 'だれに'),
    ('wait-2', 'wait for', '彼の友だちを', 'だれを'),
]
FREQUENCIES = [
    ('come-3', 'come to', '私たちはどのくらいの頻度で公園に来ますか。'),
    ('fly-1', 'fly', '彼はどのくらいの頻度で公園で赤いたこを飛ばしますか。'),
    ('rest-3', 'rest', '彼らはどのくらいの頻度でベンチで休みますか。'),
    ('draw-1', 'draw', '私たちはどのくらいの頻度で学校でうさぎをかきますか。'),
    ('dance-3', 'dance', '彼はどのくらいの頻度で部屋でおどりますか。'),
    ('clean-3', 'clean', '彼女はどのくらいの頻度で学校で黒板をそうじしますか。'),
]


def action_parts(base, verb, omit):
    slots = base['slots']
    past = base['meaning'] == 'past'
    support = 'did' if past else 'does' if slots['S']['en'] in ('He', 'She', 'It') else 'do'
    parts = [['疑問の支え', support, 'した' if past else 'する'], subject_card(base),
             ['述語', verb, slots['predicate']['ja']]]
    for key, role in (('P1', 'P1'), ('P2', 'P2'), ('place', '場所'), ('time', '時')):
        part = slots[key]
        if key != omit and part['en']:
            parts.append([role, part['en'], part['ja']])
    return parts


def action_questions(by_id):
    for i, (key, verb, person, unknown) in enumerate(CONTACTS):
        for suffix in ('', '-past'):
            base = by_id['build-' + key + suffix]
            assert person in base['ja'], base['id']
            ja = base['ja'].replace(person, unknown).removesuffix('。') + 'か。'
            yield question('who-' + key + suffix, base, 'who', 'P1', ja, action_parts(base, verb, 'P1'),
                           ['contact', i], note='動作の相手を聞く Who です。主語の前に助述部が出ます。')
        base = by_id['build-' + key]
        ja = base['ja'].replace('は', 'はなぜ', 1).removesuffix('。') + 'か。'
        yield question('why-' + key, base, 'why', 'reason', ja, action_parts(base, verb, None),
                       ['why', base['id']])
    for key, verb, ja in FREQUENCIES:
        base = by_id['build-' + key]
        yield question('frequency-' + key, base, 'how', 'frequency', ja, action_parts(base, verb, 'time'),
                       ['frequency', base['id']], second=('often', '頻度'))


def question_families(by_id):
    yield from object_questions(by_id)
    yield from events_and_distances()
    yield from action_questions(by_id)
