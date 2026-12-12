"""Build the fourth member of a Level 2 tense comparison from its reviewed scene."""
from advanced_variants import verb_forms
from curriculum_text import SLOTS, japanese_sentence, slot as pair
from construction_scenes import annotate_scene


# Other verbs in these scenes use the same English form for past and participle.
PARTICIPLES = {
    'went': 'gone', 'came': 'come', 'ran': 'run', 'swam': 'swum', 'flew': 'flown',
    'rode': 'ridden', 'woke': 'woken', 'ate': 'eaten', 'drank': 'drunk',
    'wrote': 'written', 'drew': 'drawn', 'sang': 'sung', 'took': 'taken',
    'gave': 'given', 'got': 'gotten', 'showed': 'shown', 'spoke': 'spoken',
    'chose': 'chosen', 'wore': 'worn',
}

# Where the picture supports a concrete result, name what is true now.
# Other activities use the same experience reading as the bicycle picture set.
RESULTS = {
    'come': '今はもう着いています', 'wake': '今はもう目が覚めています',
    'stop': '今も止まったままです', 'eat': '今はもう食べ終わっています',
    'drink': '今はもう飲み終わっています', 'cook': '今は料理ができています',
    'bake': '今はもう焼き上がっています', 'peel': '今はもう皮がむけています',
    'pour': '今はコップに入っています', 'wash': '今はきれいになっています',
    'write': '今も書いたものが残っています', 'draw': '今は絵ができています',
    'open': '今も開いています', 'close': '今も閉じたままです',
    'put': '今もそこにあります', 'take': '今もその写真が残っています',
    'get': '今はそれを持っています',
    'join': '今はその一員です', 'make': '今はもうできあがっています',
    'build': '今はもうできあがっています', 'fix': '今はもう直っています',
    'clean': '今はきれいになっています', 'buy': '今はそれが手元にあります',
    'save': '今もそのお金を取ってあります',
    'pay': '今はもう支払いが済んでいます', 'find': '今はそれがどこにあるか分かっています',
}


def present_perfect(base, previous):
    group = base['group']
    slots = {role: part.copy() for role, part in base['slots'].items()}
    subject = slots['S']['en']
    auxiliary = 'have' if subject in {'I', 'You', 'We', 'They'} else 'has'
    slots['support'] = pair('もっている', auxiliary)
    slots['time'] = pair()
    if previous.get('statePredicate'):
        complement = slots['predicate']
        noun = group == 'be-noun'
        slots['time'] = pair('4月から', 'since April') if noun else pair('けさから', 'since this morning')
        label = complement['ja']
        past_label = label[:-1] + 'かった' if label.endswith('い') else label + 'だった'
        slots['predicate'] = pair(past_label, 'been ' + complement['en'])
        continuing_state = {
            '生徒': '生徒として学校に通っています', 'お手伝い係': 'お手伝い係をしています',
            'チームメイト': '同じチームの仲間です', 'クラスの当番': 'クラスの当番をしています',
            'うれしい': 'うれしい気持ちで過ごしています', 'いそがしい': 'いそがしくしています',
            '静か': '静かにしています', '眠い': '眠くて、今も眠気が続いています',
            '準備万端': '準備ができていて、今も準備万端です',
        }
        ja = japanese_sentence(slots, base['frame'], time=slots['time']['ja'] + '今までずっと',
                               predicate=continuing_state.get(label, label + 'です'))
    else:
        past_word, separator, following = previous['slots']['predicate']['en'].partition(' ')
        participle = PARTICIPLES.get(past_word, past_word)
        polite = slots['predicate']['ja']
        if group == 'wear':
            polite = polite.replace('かぶっています', 'かぶります').replace('着ています', '着ます')
        action = '着た' if polite == '着ます' else verb_forms(polite)[2]
        label = action
        if group == 'play' and action == 'した':
            label = '遊んだ'
        elif group == 'ask' and action == 'した':
            label = 'たずねた'
        elif group == 'make' and base['frame'] == 'object-description':
            label = 'させた'
        elif group == 'walk' and following == 'through':
            label = '歩いて通った'
        result = RESULTS.get(group)
        if group == 'go':
            # The park and library are visits ("been to"). The pool scene
            # illustrates still being away ("gone to"), regardless of person.
            if slots['P1']['en'] == 'the pool':
                result = '今はまだ戻っていません'
            else:
                participle = 'been'
        if group == 'join' and slots['P1']['en'] == 'the game':
            result = '今はいっしょに遊んでいます'
        if group == 'give':
            recipient = slots['P1']['ja'].removesuffix('に')
            result = f'今は{recipient}の手元にあります'
        if group == 'make' and base['frame'] == 'object-description':
            result = '今も彼女はうれしそうです'
        slots['predicate'] = pair(label, participle + separator + following)
        if result:
            te_form = action[:-1] + ('で' if action.endswith('だ') else 'て')
            ja = japanese_sentence(slots, base['frame'], predicate=f'{te_form}、{result}')
        else:
            ja = japanese_sentence(slots, base['frame'], lead='これまでに',
                                   predicate=action + 'ことがあり、今もその経験をもっています')
    blocks = [[role, slots[role]['en']] for role in ('S', 'support', *SLOTS[1:]) if slots[role]['en']]
    q = {**base, 'id': base['id'] + '-experience', 'meaning': 'experience', 'slots': slots,
         'blocks': blocks, 'en': ' '.join(word for _, word in blocks) + '.', 'ja': ja}
    annotate_scene(q)
    return q
