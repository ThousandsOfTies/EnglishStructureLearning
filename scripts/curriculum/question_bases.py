"""Affirmative scene cards for the original, individually authored questions."""
from .comparisons import statement


HOME = ('at home', '家で')
SCHOOL = ('at school', '学校で')
PARK = ('in the park', '公園で')
DAILY = ('every day', '毎日')
AFTER = ('after school', '放課後に')
YESTERDAY = ('yesterday', '昨日')
TODAY = ('today', '今日')
PLAY = ('play', 'プレーする')
SOCCER = ('soccer', 'サッカー')
READ = ('read', '読む')
WANT = ('want', 'ほしい')
MAKE = ('make', '作る')
HAT = ('a paper hat', '紙のぼうし')


def question_bases(by_id):
    """Use full rather than guessed text, with explicit links for viewpoint changes."""
    known = {q['en']: q for q in by_id.values() if q['level'] == 1}
    added = []

    def pair(key, art, subject, verb, basic_ja, full_ja='', obj=(), other=(), *,
             place=(), time=(), be='', form=None, meaning=None, frame='one-parameter', modal=''):
        q = by_id['level3-' + key]
        args = dict(theme=q['theme'], subject=subject, obj=obj, other=other, frame=frame, art=art)
        present_be = {'was': 'is', 'were': 'are'}.get(be, be)
        plain = statement('simple-' + key, ja=basic_ja, predicate=verb, be='' if form else present_be, **args)
        if plain['en'] not in known:
            known[plain['en']] = plain
            added.append(plain)
        base = known[plain['en']]
        if full_ja:
            base = statement('scene-' + key, ja=full_ja, predicate=form or verb, place=place,
                             time=time, be=be, meaning=meaning, foundation=base['id'], **args)
            added.append(base)
        if modal:
            slots = base['slots']
            blocks = [['S', slots['S']['en'], slots['S']['ja']], ['助動詞', 'can', '〜できる（可能だと言える）'],
                      ['述語', verb[0].removesuffix('s') if subject == 'She' else verb[0], verb[1]]]
            for k, role in (('P1', 'P1'), ('P2', 'P2'), ('place', '場所')):
                if slots[k]['en']:
                    blocks.append([role, slots[k]['en'], slots[k]['ja']])
            modal_example = dict(id='pair-can-' + key, theme=q['theme'], level=3, practiceFormat='modifiers',
                                 base=base['en'], unit='degree', blocks=blocks, focus='can・できる', ja=modal,
                                 en=' '.join(word for _, word, _ in blocks) + '.', scene={'art': art},
                                 practiceBaseId=base['id'], foundationId=base.get('foundationId', base['id']))
            assert modal_example['en'] == q['base'], q['id']
            added.append(modal_example)
        else:
            assert base['en'] == q['base'], (q['id'], base['en'], q['base'])
        return base

    pair('02', ['plain', 'level3-02'], 'She', ('plays', 'プレーする'), '彼女はサッカーをします。',
         '彼女は公園でサッカーをします。', SOCCER, place=PARK)
    pair('03', ['plain', 'level3-03'], 'You', ('happy', 'うれしい'), 'あなたはうれしいです。',
         'あなたは今日うれしいです。', time=TODAY, be='are')
    pair('04', ['daily', 0], 'You', ('ride', '乗る'), 'あなたは自転車に乗ります。',
         obj=('a bike', '自転車'), modal='あなたは自転車に乗れます。')
    pair('20', ['single', 'read-books'], 'You', READ, 'あなたは本を何冊か読みます。', 'あなたは家で本を何冊か読みます。',
         ('books', '何冊かの本'), place=HOME)
    pair('21', ['action', 13], 'You', PLAY, 'あなたはサッカーをします。',
         'あなたは放課後にサッカーをします。', SOCCER, time=AFTER)
    pair('22', ['home', 15], 'You', ('clean', 'そうじする'), 'あなたは自分の部屋をそうじします。',
         'あなたは昨日自分の部屋をそうじしました。', ('your room', '自分の部屋'), time=YESTERDAY,
         form=('cleaned', 'そうじする'), meaning='past')
    pair('23', ['action', 15], 'You', MAKE, 'あなたは紙のぼうしを作ります。',
         obj=HAT, modal='あなたは紙のぼうしを作れます。')
    pair('37', ['single', 'read-one-book'], 'You', READ, 'あなたは本を1冊読みます。', 'あなたは本を1冊読んでいます。',
         ('a book', '1冊の本'), be='are', form=('reading', '読んでいる'), meaning='ongoing')
    pair('q-do-eat-lunch-at-school', ['plain', 'level3-q-do-eat-lunch-at-school'], 'She', ('eats', '食べる'),
         '彼女はお弁当を食べます。', '彼女は毎日学校でお弁当を食べます。', ('her lunch', 'お弁当'), place=SCHOOL, time=DAILY)
    pair('q-do-read-picture-books-at-home', ['daily', 11], 'They', READ, '彼らは絵本を読みます。',
         '彼らは毎日家で絵本を読みます。', ('picture books', '絵本'), place=HOME, time=DAILY)
    pair('q-did-sing-at-school', ['daily', 1], 'She', ('sings', '歌う'), '彼女は歌を歌います。',
         '彼女は昨日学校で歌を歌いました。', ('a song', '歌'), place=SCHOOL, time=YESTERDAY, form=('sang', '歌う'), meaning='past')
    pair('q-can-sing-with-a-friend', ['panel', 'intro-sing-with'], 'You', ('sing', '歌う'),
         'あなたは友だちと歌を歌います。', 'あなたは家で友だちと歌を歌います。', ('a song', '歌'),
         ('with your friend', '友だちと'), place=HOME, frame='object-companion', modal='あなたは家で友だちと歌を歌えます。')
    pair('05', ['action', 10], 'You', READ, 'あなたは動物の本を読みます。',
         'あなたは家で動物の本を読みます。', ('an animal book', '動物の本'), place=HOME)
    pair('10', ['action', 11], 'You', ('give', 'あげる'), 'あなたは彼女に花をあげます。',
         'あなたは家で彼女に花をあげます。', ('her', '彼女'), ('a flower', '花'), place=HOME, frame='recipient-thing')
    pair('30', ['daily', 2], 'You', ('eat', '食べる'), 'あなたはトーストを食べます。',
         'あなたは朝食にトーストを食べます。', ('toast', 'トースト'), time=('for breakfast', '朝食に'))
    pair('38', ['daily', 3], 'She', ('holds', '持つ'), '彼女は箱を持ちます。',
         '彼女は箱を持っています。', ('a box', '箱'), be='is', form=('holding', '持っている'), meaning='ongoing')
    pair('43', ['home', 3], 'You', ('like', '好き'), 'あなたは青が好きです。', obj=('blue', '青'))
    pair('45', ['daily', 10], 'You', ('see', '見る'), 'あなたは白い猫を見ます。',
         'あなたは公園で白い猫を見ます。', ('a white cat', '白い猫'), place=PARK, modal='あなたは公園で白い猫を見ることができます。')
    pair('46', ['single', 'birthday-song', 'birthday-song-school'], 'She', ('sings', '歌う'), '彼女は誕生日の歌を歌います。',
         '彼女は学校で誕生日の歌を歌いました。', ('a birthday song', '誕生日の歌'), place=SCHOOL,
         form=('sang', '歌う'), meaning='past')
    pair('48', ['home', 2], 'You', ('like', '好き'), 'あなたはうさぎが好きです。', obj=('rabbits', 'うさぎ'))
    pair('49', ['daily', 9], 'He', ('reads', '読む'), '彼は動物の本を読みます。',
         '彼は家で動物の本を読みます。', ('animal books', '動物の本'), place=HOME)
    pair('51', ['daily', 4], 'You', ('bake', '焼く'), 'あなたはバナナケーキを焼きます。',
         'あなたは台所でバナナケーキを焼いています。', ('a banana cake', 'バナナケーキ'), place=('in the kitchen', '台所で'),
         be='are', form=('baking', '焼いている'), meaning='ongoing')
    pair('what-do-eat-at-home', ['daily', 5], 'She', ('eats', '食べる'), '彼女はカレーを食べます。',
         '彼女は毎日家でカレーを食べます。', ('curry', 'カレー'), place=HOME, time=DAILY)
    pair('06', ['daily', 6], 'She', ('gives', 'くれる'), '彼女はあなたにシールをくれます。',
         '彼女は学校であなたにシールをくれます。', ('you', 'あなた'), ('a sticker', 'シール'), place=SCHOOL, frame='recipient-thing')
    pair('09', ['action', 9], 'You', ('call', '電話する'), 'あなたはおばあちゃんに電話します。',
         'あなたは日曜日におばあちゃんに電話します。', ('Grandma', 'おばあちゃん'), time=('on Sundays', '日曜日に'))
    pair('32', ['single', 'open-door-outward'], 'She', ('opens', '開ける'), '彼女はドアを開けます。', obj=('the door', 'ドア'))
    pair('07', ['action', 13], 'You', PLAY, 'あなたはサッカーをします。',
         'あなたは放課後に公園でサッカーをします。', SOCCER, place=PARK, time=AFTER)
    pair('40', ['daily', 7], 'You', ('fly', '飛ばす'), 'あなたはたこを飛ばします。',
         'あなたは公園でたこを飛ばします。', ('a kite', 'たこ'), place=PARK)
    pair('08', ['home', 15], 'You', ('clean', 'そうじする'), 'あなたは自分の部屋をそうじします。',
         'あなたは土曜日に自分の部屋をそうじします。', ('your room', '自分の部屋'), time=('on Saturdays', '土曜日に'))
    pair('34', ['daily', 8], 'You', ('water', '水をやる'), 'あなたは花に水をやります。',
         'あなたは朝に花に水をやります。', ('the flowers', '花'), time=('in the morning', '朝に'))
    for key, picture, item, label in [
        ('16', 'want-blue-book', 'the blue book', '青い本'),
        ('33', 'want-yellow-umbrella', 'the yellow umbrella', '黄色いかさ'),
        ('52', 'want-blue-card', 'the blue card', '青いカード'),
    ]:
        pair(key, ['single', picture], 'You', WANT, f'あなたは{label}がほしいです。', obj=(item, label))
    pair('39', ['panel', 'intro-take-bus'], 'You', ('take', '乗る'), 'あなたは青いバスに乗ります。', obj=('the blue bus', '青いバス'))
    pair('54', ['home', 11], 'She', ('chooses', '選ぶ'), '彼女は赤いぼうしを選びます。',
         '彼女はお店で赤いぼうしを選びました。', ('the red hat', '赤いぼうし'), place=('at a shop', 'お店で'),
         form=('chose', '選ぶ'), meaning='past')
    pair('55', ['home', 12], 'You', ('use', '使う'), 'あなたは青いカップを使います。',
         'あなたは家で青いカップを使います。', ('the blue cup', '青いカップ'), place=HOME)
    pair('56', ['daily', 12], 'We', ('play', '遊ぶ'), '私たちはカードゲームで遊びます。',
         '私たちは家でカードゲームで遊びます。', ('a card game', 'カードゲーム'), place=HOME, modal='私たちは家でカードゲームで遊べます。')
    pair('57', ['daily', 13], 'He', ('colors', '色をぬる'), '彼は花の絵に色をぬります。',
         '彼は授業中に花の絵に色をぬっています。', ('a flower picture', '花の絵'), time=('in class', '授業中に'),
         be='is', form=('coloring', '色をぬっている'), meaning='ongoing')
    pair('58', ['home', 7], 'She', ('plays', 'ひく'), '彼女はピアノをひきます。',
         obj=('the piano', 'ピアノ'), modal='彼女はピアノをひけます。')
    pair('61', ['home', 4], 'He', ('goes to', '行く'), '彼は図書館へ行きます。',
         '彼は昨日図書館へ行きました。', ('the library', '図書館'), form=('went to', '行く'), time=YESTERDAY, meaning='past')
    pair('62', ['home', 5], 'They', ('wear', '着る'), '彼らはコートを着ます。',
         '彼らは今日コートを着ています。', ('coats', 'コート'), be='are', time=TODAY, form=('wearing', '着ている'), meaning='ongoing')
    pair('63', ['home', 6], 'She', ('sleepy', '眠い'), '彼女は眠いです。', '彼女は授業中に眠かったです。',
         time=('in class', '授業中に'), be='was', meaning='past')
    for key, tile, obj, label in [('17', ['action', 15], HAT, '紙のぼうし'),
                                  ('36', ['daily', 14], ('a paper airplane', '紙ひこうき'), '紙ひこうき')]:
        pair(key, tile, 'You', MAKE, f'あなたは紙を折って{label}を作ります。', obj=obj,
             other=('by folding paper', '紙を折って'), frame='object-method')
    pair('64', ['panel', 'intro-fine'], 'You', ('fine', '元気'), 'あなたは元気です。',
         'あなたは今日元気です。', time=TODAY, be='are')
    pair('66', ['panel', 'intro-game-fun'], ('The soccer game', 'サッカーの試合'), ('fun', '楽しい'),
         'サッカーの試合は楽しいです。', '昨日のサッカーの試合は楽しかったです。', time=YESTERDAY, be='was', meaning='past')
    pair('67', ['panel', 'intro-school-by-bus'], 'You', ('go to', '行く'), 'あなたはバスで学校へ行きます。',
         'あなたは毎朝バスで学校へ行きます。', ('school', '学校'), ('by bus', 'バスで'), time=('every morning', '毎朝'), frame='object-method')
    pair('68', ['panel', 'intro-open-with-key'], 'He', ('opens', '開ける'), '彼は鍵で箱を開けます。',
         '彼は鍵で箱を開けました。', ('the box', '箱'), ('with a key', '鍵で'), form=('opened', '開ける'),
         frame='object-method', meaning='past')
    pair('69', ['panel', 'intro-help-you'], 'I', ('help', '手伝う'), '私はあなたを手伝います。',
         obj=('you', 'あなた'), modal='私はあなたを手伝えます。')
    pair('74', ['panel', 'intro-many-books'], 'You', ('have', '持つ'), 'あなたはたくさんの本を持っています。',
         'あなたは家にたくさんの本を持っています。', ('many books', 'たくさんの本'), place=('at home', '家に'))
    pair('76', ['home', 13], 'You', ('see', '見る'), 'あなたは2羽の鳥を見ます。',
         'あなたは木の中に2羽の鳥を見ます。', ('two birds', '2羽の鳥'), place=('in the tree', '木の中に'),
         modal='あなたは木の中に2羽の鳥を見ることができます。')
    # Keep the tears identical to "I cry." The speakers and frame cue person and tense.
    cry_panel = ['panel', 'intro-cry']
    cry = statement('cry', 'theme-stand', 'あなたは泣きます。', 'You', ('cry', '泣く'), cry_panel)
    crying = statement('crying', 'theme-stand', 'あなたは泣いています。', 'You', ('crying', '泣いている'),
                       cry_panel, be='are', meaning='ongoing', foundation=cry['id'])
    added.extend([cry, crying])
    by_id['level3-35']['practiceBaseId'] = crying['id']
    by_id['level3-15']['practiceBaseId'] = 'intro-happy-you'
    return added
