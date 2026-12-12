"""Load authored scenes and prepare the source of all tense and advanced variants."""
import re

from construction_scenes import annotate_scene, refine
from construction_settings import (
    CONNECTORS, NO_DEFAULTS, OUTDOOR_VERBS, PLACE_BY_SCENE, SCENE_CONTEXTS,
    SCHOOL_VERBS, SETTING_VERBS, VARIANT_CONTEXTS,
)
from curriculum_text import SOURCE_SUBJECTS, SLOTS as SOURCE_SLOTS, japanese_sentence, slot, source_pair, third_person

from . import PRACTICE_SLOTS
from .tense import set_predicate_support
from .validation import validate_source_scenes


def own(text, variant):
    return re.sub(r'\bmy\b', ('my', 'her', 'our')[variant], text)


def make_example(key, group, number, values):
    values['P1'] = values.pop('P', slot())
    values.setdefault('P2', slot())
    double = {
        'give': [('弟に', 'my brother', 'シールを', 'a sticker'), ('友だちに', 'her friend', 'カードを', 'a card'), ('妹に', 'our sister', '花を', 'a flower')],
        'send': [('おばあちゃんに', 'Grandma', 'カードを', 'a card'), ('友だちに', 'her friend', '手紙を', 'a letter'), ('お父さんに', 'Dad', '写真を', 'a photo')],
        'show': [('お母さんに', 'Mom', '絵を', 'my picture'), ('友だちに', 'her friend', '地図を', 'a map'), ('弟に', 'our brother', 'ロボットを', 'a robot')],
        'tell': [('妹に', 'my sister', '予定を', 'the plan'), ('友だちに', 'her friend', '答えを', 'the answer'), ('お父さんに', 'Dad', '時刻を', 'the time')],
        'ask': [('先生に', 'the teacher', '質問を', 'a question'), ('お父さんに', 'Dad', '質問を', 'a question'), ('友だちに', 'our friend', '名前を', 'their name')],
        'teach': [('弟に', 'my brother', '新しいゲームを', 'a new game'), ('友だちに', 'her friend', '歌を', 'a song'), ('妹に', 'our sister', 'ダンスを', 'a dance')],
    }
    frame = 'one-parameter' if values['P1']['en'] else 'no-parameter'
    if group == 'invite':
        frame = 'object-location'
    if group == 'save' and values['P2']['en']:
        frame = 'object-purpose'
    if values['P2']['en'].startswith('with ') or values['P2']['en'] == 'by myself':
        frame = 'object-companion'
    if group in double:
        j1, e1, j2, e2 = double[group][number - 1]
        values['P1'], values['P2'] = slot(j1, e1), slot(j2, e2)
        frame = 'recipient-thing'
    if group == 'call' and number == 3:
        values['predicate'] = slot('呼びます', 'call')
        values['P1'], values['P2'] = slot('うちの犬を', 'our dog'), slot('ポチと', 'Pochi')
        values['time'] = slot()
        frame = 'object-description'
    if group == 'keep' and number == 1:
        values['predicate'] = slot('保ちます', 'keep')
        values['P1'], values['P2'] = slot('自分の部屋を', 'my room'), slot('きれいに', 'clean')
        values['place'], values['time'] = slot(), slot('毎日', 'every day')
        frame = 'object-description'
    if group == 'make' and number == 3:
        values['predicate'] = slot('します', 'make')
        values['P1'], values['P2'] = slot('妹を', 'our sister'), slot('うれしい気持ちに', 'happy')
        frame = 'object-description'
    if group in {'listen', 'hear'} and values['P1']['en'] in {'birds singing', 'a dog barking'}:
        animal, action = values['P1']['en'].rsplit(' ', 1)
        subject, activity = ('鳥が', 'さえずっている') if animal == 'birds' else ('犬が', 'ほえている')
        values['P1'] = slot(subject, animal)
        values['P2'] = slot(activity + ('のを' if group == 'listen' else 'のが'), action)
        frame = 'object-description'
    if group in {'put', 'pour', 'bring'} or (group == 'keep' and number != 1):
        values['P2'], values['place'] = values['place'], slot()
        frame = 'object-location'
    en = ' '.join(values[k]['en'] for k in SOURCE_SLOTS if values[k]['en']) + '.'
    ja = japanese_sentence(values, frame)
    return {'id': key, 'group': group, 'variant': number, 'slots': values,
            'ja': ja, 'en': en, 'frame': frame, 'authorship': 'original-six-slots-v1'}


def tense_picture_examples():
    # Forms match the four approved illustrations for each activity.
    actions = [
        ('bicycle', '自転車に', 'a bike', ('乗る', '乗った', '乗っている'), ('ride', 'rode', 'riding', 'ridden')),
        ('pony', 'ポニーに', 'a pony', ('乗る', '乗った', '乗っている'), ('ride', 'rode', 'riding', 'ridden')),
        ('kite', 'たこを', 'a kite', ('あげる', 'あげた', 'あげている'), ('fly', 'flew', 'flying', 'flown')),
        ('rope', 'ロープを', 'rope', ('跳ぶ', '跳んだ', '跳んでいる'), ('jump', 'jumped', 'jumping', 'jumped')),
        ('violin', 'バイオリンを', 'the violin', ('弾く', '弾いた', '弾いている'), ('play', 'played', 'playing', 'played')),
        ('ball', 'ボールを', 'a ball', ('ける', 'けった', 'けっている'), ('kick', 'kicked', 'kicking', 'kicked')),
        ('piano', 'ピアノを', 'the piano', ('弾く', '弾いた', '弾いている'), ('play', 'played', 'playing', 'played')),
        ('flowers', '花に', 'the flowers', ('水をやる', '水をやった', '水をやっている'), ('water', 'watered', 'watering', 'watered')),
        ('paint', '絵を', 'a picture', ('描く', '描いた', '描いている'), ('paint', 'painted', 'painting', 'painted')),
        ('sushi', 'のり巻きを', 'sushi rolls', ('作る', '作った', '作っている'), ('make', 'made', 'making', 'made')),
    ]
    themes = {
        'bicycle': 'theme-go', 'pony': 'theme-go', 'kite': 'theme-play', 'rope': 'theme-play',
        'violin': 'theme-like', 'ball': 'theme-play', 'piano': 'theme-like',
        'flowers': 'theme-stand', 'paint': 'theme-like', 'sushi': 'theme-eat',
    }
    for number, (key, ja_object, en_object, ja, en) in enumerate(actions, 1):
        family = 'tense-' + key
        forms = [('routine', ja[0], en[0]), ('ongoing', ja[2], 'am ' + en[2]),
                 ('past', ja[1], en[1]), ('experience', ja[1] + 'ことがある', 'have ' + en[3])]
        for meaning, verb_ja, verb_en in forms:
            example_id = family if meaning == 'routine' else family + '-' + meaning
            q = make_example(example_id, 'tense-pictures', number, {
                'S': slot('私が', 'I'), 'predicate': slot(verb_ja, verb_en),
                'P': slot(ja_object, en_object), 'place': slot(), 'time': slot()})
            q.update(contrastFamily=family, meaning=meaning, theme=themes[key])
            if key == 'rope':
                action = {'routine': 'する', 'past': 'した', 'ongoing': 'している', 'experience': 'したことがある'}
                q['ja'] = f"私がなわとびを{action[meaning]}。"
            if meaning == 'experience':
                activity = 'なわとびをした' if key == 'rope' else ja_object + ja[1]
                q['ja'] = ('私は花に水をやって、今も水やりが済んだ状態が続いている。' if key == 'flowers'
                           else f'私はこれまでに{activity}ことがあり、今もその経験をもっている。')
            yield q


def additional_be_examples():
    scenes = [
        ('be-noun', 4, ('私は', 'I'), ('クラスの当番です', 'am a class helper'), ('クラスの当番でした', 'was a class helper')),
        ('be-adjective', 4, ('彼女は', 'She'), ('眠いです', 'is sleepy'), ('眠かったです', 'was sleepy')),
        ('be-adjective', 5, ('彼らは', 'They'), ('準備万端です', 'are ready'), ('準備万端でした', 'were ready')),
    ]
    for group, number, subject, current, past in scenes:
        family = f'build-{group}-{number}'
        for suffix, meaning, predicate, time in (
            ('', 'state', current, slot()),
            ('-past', 'past', past, slot('昨日', 'yesterday')),
        ):
            q = make_example(family + suffix, group, number, {
                'S': slot(*subject), 'predicate': slot(*predicate),
                'place': slot(), 'time': time,
            })
            q.update(contrastFamily=family, meaning=meaning)
            if meaning == 'past':
                q['statePredicate'] = True
            annotate_scene(q)
            yield q


def build_source_scenes(data_dir):
    rows, groups = [], []
    themes = []
    theme = None
    for line in (data_dir / 'original-curriculum.txt').read_text(encoding='utf-8').splitlines():
        if line.startswith('@'):
            theme = {'id': '', 'label': line[1:].strip()}
            themes.append(theme)
            continue
        if not line or line.startswith('#'):
            continue
        verb, ja_v, objects, *extra = line.split('|')
        # Keep 98 everyday lexical verbs plus two kinds of be predicates.
        if verb in {'greet', 'tidy'}:
            continue
        if not theme['id']:
            theme['id'] = 'theme-' + verb
        groups.append({'key': verb, 'label': 'wake up' if verb == 'wake' else verb,
                       'ja': ja_v, 'theme': theme['id']})
        objects = [source_pair(t) for t in objects.split(';')]
        modifiers = [source_pair(t) for t in extra[0].split(';')] if extra else [('', '')]
        for i, ((ja_s, en_s), (ja_p, en_p)) in enumerate(zip(SOURCE_SUBJECTS, objects)):
            values = {k: slot() for k in ('S', 'predicate', 'P', 'place', 'time')}
            en_v = third_person(verb) if i == 1 else verb
            if verb == 'wake':
                en_v += ' up'
            values['S'] = slot(ja_s, en_s)
            values['predicate'] = slot(ja_v, en_v)
            if verb == 'learn' and en_p in {'a new song', 'a new dance'}:
                values['predicate']['ja'] = '習います'
            en_p = own(en_p, i)
            if verb == 'play' and i == 0:
                ja_p, en_p = 'サッカーを', 'soccer'
            if verb == 'walk' and en_p.startswith('through '):
                values['predicate']['ja'] = '歩いていきます'
            ja_m, en_m = modifiers[i if len(modifiers) == 3 else 0]
            en_m = own(en_m, i)

            if verb in SETTING_VERBS or (verb == 'walk' and en_p.startswith('by ')) or (verb == 'dance' and not en_p.startswith('to ')):
                values['place'] = slot(ja_p, en_p)
                ja_p = en_p = ''
            else:
                for connector in CONNECTORS.get(verb, ()):
                    if en_p.startswith(connector):
                        values['predicate']['en'] += ' ' + connector.strip()
                        en_p = en_p[len(connector):]
                        break

            if en_m:
                if en_m.startswith('with ') and ja_m.endswith('と'):
                    values['P2'] = slot(ja_m, en_m)
                elif verb == 'save' and en_m.startswith('for '):
                    values['P2'] = slot(ja_m, en_m)
                elif en_m in {'slowly', 'carefully'} or (verb == 'wash' and en_m == 'with water'):
                    # The requested five slots have no manner column. Keep
                    # this draft focused rather than hiding manner in time.
                    pass
                elif en_m == 'here' or en_m.startswith(('in ', 'on the ', 'into ', 'at the ')) and en_m not in {'in the morning', 'in summer'}:
                    values['place'] = slot(ja_m, en_m)
                else:
                    values['time'] = slot(ja_m, en_m)

            values['P'] = slot(ja_p, en_p)
            if verb not in NO_DEFAULTS:
                if not values['place']['en']:
                    if verb in SCHOOL_VERBS:
                        values['place'] = slot('学校で', 'at school')
                    elif verb in OUTDOOR_VERBS:
                        values['place'] = slot('公園で', 'in the park')
                    else:
                        values['place'] = slot('家で', 'at home')
                if not values['time']['en']:
                    values['time'] = slot('授業中に', 'in class') if verb in SCHOOL_VERBS else slot('放課後に', 'after school')

            context = SCENE_CONTEXTS.get(verb, {}) | VARIANT_CONTEXTS.get((verb, i + 1), {})
            if (pictured_place := PLACE_BY_SCENE.get(f'{verb}-{i+1}')):
                context['place'] = pictured_place
            values.update({role: slot(*text) for role, text in context.items()})
            if verb == 'ask' and i < 2:
                values['predicate']['ja'] = 'します'
            if verb == 'invite':
                values['P2'] = slot(ja_m, en_m)
            if verb == 'wear':
                values['predicate']['ja'] = 'かぶっています' if i == 0 else '着ています'
            if verb == 'change' and i == 1:
                values['predicate']['ja'] = 'はきかえます'
            rows.append(make_example(f'build-{verb}-{i+1}', verb, i+1, values))

    be_examples = [
        ('be-noun', 'be＋名詞', [
            ('私は', 'I', '生徒です', 'am a student', '', '', '', ''),
            ('姉は', 'My sister', 'お手伝い係です', 'is a helper', '図書館で', 'at the library', '土曜日には', 'on Saturdays'),
            ('私たちは', 'We', 'チームメイトです', 'are teammates', '学校では', 'at school', '', ''),
        ]),
        ('be-adjective', 'be＋形容詞', [
            ('私は', 'I', 'うれしいです', 'am happy', '家で', 'at home', '今日', 'today'),
            ('姉は', 'My sister', 'いそがしいです', 'is busy', '学校で', 'at school', '今日', 'today'),
            ('私たちは', 'We', '静かです', 'are quiet', '図書館で', 'in the library', '放課後は', 'after school'),
        ]),
    ]
    for key, label, examples in be_examples:
        groups.append({'key': key, 'label': label, 'ja': label, 'theme': 'theme-read'})
        for i, (sj, se, rj, re_, lj, le, tj, te) in enumerate(examples, 1):
            rows.append(make_example(f'build-{key}-{i}', key, i, {
                'S': slot(sj, se), 'predicate': slot(rj, re_), 'P': slot(),
                'place': slot(lj, le), 'time': slot(tj, te)}))

    validate_source_scenes(rows, groups)

    rows, groups = refine(rows, groups)
    themes.append({'id': 'nature', 'label': '動物と自然'})
    group_themes = {group['key']: group['theme'] for group in groups if 'theme' in group}
    group_themes.update({
        'pronouns-subject': 'theme-play',
        'pronouns-object': 'theme-play',
        'pronouns-possessive': 'theme-clean',
        'pronouns-independent': 'theme-clean',
        'pronouns-reflexive': 'theme-like',
    })
    scene_themes = {
        'build-be-adjective-1': 'theme-stand',
        'build-be-adjective-4': 'theme-stand',
        'build-like-1': 'theme-eat',
        'build-like-3': 'nature',
        'build-love-1': 'nature',
        'build-love-3': 'nature',
        'build-make-2': 'theme-eat',
        'build-make-3': 'theme-help',
        'build-take-2': 'nature',
    }
    groups.insert(0, {'key': 'tense-pictures', 'label': '10の動作', 'ja': '時制の絵くらべ'})
    rows.extend(tense_picture_examples())
    rows.extend(additional_be_examples())
    predicate_labels = {q['id']: q['slots']['predicate']['ja'] for q in rows}
    for q in rows:
        q['level'] = 1
        if 'theme' not in q:
            q['theme'] = scene_themes.get(q.get('contrastFamily'), group_themes[q['group']])
        set_predicate_support(q, predicate_labels)
        q['blocks'] = [[k, q['slots'][k]['en']] for k in PRACTICE_SLOTS if q['slots'][k]['en']]
        assert ' '.join(text for _, text in q['blocks']) + '.' == q['en'], q['id']
    return rows, groups, themes
