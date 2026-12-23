"""Write the curriculum's human-readable Markdown guides."""
from advanced_variants import PER_CELL
from construction_settings import UNITS

from . import PRACTICE_SLOTS


def write_lesson_guides(docs_dir, result, rows, there, modifiers, questions):
    groups, all_examples = result['groups'], result['examples']
    foundation_title = result['levels'][0]['label']
    lines = [f'# {foundation_title}', '']
    lines.extend(f"- {q['en']} — {q['ja']}" for q in all_examples if q['level'] == 1)
    lines += ['', '# レベル2：時と場面を加える', '',
             '基本動詞98種類と「be＋名詞」「be＋形容詞」の場面で、いつもの動き・今の動き・過去・現在完了を比べます。代名詞の練習もあります。', '',
             f"内訳：基本{result['counts']['core']}文＋今の動き{result['counts']['ongoing']}文＋過去{result['counts']['past']}文＋現在完了{result['counts']['presentPerfect']}文＋代名詞{result['counts']['pronounPractice']}文。過去の There 文も収録します。場所を補語にする4文は、レベル1の基本形からレベル2の過去、レベル3の否定、レベル4の疑問へ進みます。", '',
             '同じ場面の「いつも」「今」「過去」を比べ、過去形のすぐ後で「過去から今につながる」現在完了を練習します。再帰代名詞8文は発展扱いです。', '',
             'S → 助述部 → 述語 → P1 → P2 → 場所 → 時。使わない欄は「—」。これは英文を作るための教材上の区切りです。', '',
             '時を比べるときは同じ述語「乗る」を選び、絵から現在の「する」、過去の「した」、現在完了の「もっている」を選び分けます。英文では ride / rode / have ridden となり、現在完了の答えでは「乗った（ridden）」を確認できます。現在進行形は「である」と「乗っている」を組み合わせます。状態を表す文は「である」「であった」、今まで続く状態は「もっている」を使います。', '',
             'PはParameter（引数）の教材独自の呼び名です。go to の to は述語側、school はP1側。give は「だれに→何を」、keep は「何を→どんな状態に」をP1・P2に入れます。be＋名詞・形容詞の文ではP1・P2を空欄にします。', '',
             '場面全体の場所は［場所］へ入れます。come の行き先や live の居住先は［対象１］、put の置き先は［対象２］へ入れます。', '',
             '場所と時の両方を常に付ける必要はありません。主語に合う述語の形をそのまま練習します。', '',
             '現在完了の絵では、過去の出来事から今の話し手へ4本の縦線が伸びます。', '',
             f'{foundation_title}。レベル2：時と場面。レベル3：助動詞・否定・頻度。レベル4：疑問文。', '',
             '「かどうか」は疑問文の先頭に置く教材上の目印（黙疑問主部）です。英文では書かず、発音もしません。S以外をたずねる直接疑問文では助動詞・be・doを主語の前に出します。SをたずねるwhoはSの位置に入ります。', '',
             f"追加例文：[レベル3・{result['counts']['level3']}文](level2-examples.md) / [レベル4・{result['counts']['level4']}文](level3-examples.md)", '']
    for group in [*groups, dict(key='comparison', label='文のくらべ方', ja='発展問題のもとの文')]:
        lines.extend([f"## {group['label']}：{group['ja']}", '',
                      '| 捉え方 | S | 助述部 | 述語 | P1 | P2 | 場所 | 時 |', '| --- | --- | --- | --- | --- | --- | --- | --- |'])
        examples = [q for q in rows if q['group'] == group['key']]
        for q in examples:
            label = {'routine': 'いつもの動き', 'ongoing': '今している', 'past': '過去', 'experience': '現在完了（今につながる）', 'state': '状態'}[q['meaning']]
            parts = [q['slots'][k]['en'] or q['slots'][k]['ja'] or '—' for k in PRACTICE_SLOTS]
            lines.append('| ' + label + ' | ' + ' | '.join(parts) + ' |')
        lines.append('')
        for q in examples:
            lines.append(f"- {q['en']} — {q['ja']}")
            if q.get('note'):
                lines.append('  補足：' + q['note'])
            if q.get('pronounFocus'):
                lines.append('  場面：' + q['scene']['viewpoint'])
        lines.append('')
    lines.extend(f"- {q['en']} — {q['ja']}" for q in there if q['level'] == 2)
    (docs_dir / 'construction-examples.md').write_text('\n'.join(lines), encoding='utf-8')
    # Retain the guide filenames used before the four-level curriculum.
    for level, title, exercises, filename in (
        (3, '助動詞・否定・頻度', modifiers, 'level2-examples.md'),
        (4, '疑問文と倒置', questions, 'level3-examples.md'),
    ):
        lines = [f'# レベル{level}：{title}・{len(exercises)}文', '',
                 '日本語のカードを、できあがる英文の順に並べます。', '',
                 f'「元の文」がある例の多くは、レベル2の場面から組み合わせごとに{PER_CELL}文ずつ自動で作りました。', '']
        if level == 3:
            lines.extend(['同じ場面で might・can・should・must を比べる練習から始め、そのあとで「ふだん・過去・今・状態・経験」の否定と、頻度を練習します。', '',
                          '助動詞は、場面に合う日本語に、その助動詞に共通する意味を括弧で添えます。', ''])
        else:
            lines.extend(['疑問文の練習では、先頭に「なに（何）」「だれ（誰）」「かどうか」などの疑問主部を置きます。主語以外をたずねる文では、その次に最初の助述部を置きます。', '',
                          '前へ出るのは助述部１だけです。画面では主語のあとに元の席を「空席」の枠として残し、「いつも」や助述部２（Can you always be happy? の always と be）はその空席のところに残します。', '',
                          '「かどうか」（黙疑問主部 whether）は練習用の目印です。完成英文や読み上げには含めません。', '',
                          'Who が主語で一般動詞が続く文では、練習で黙助述部の「する」を置きます。完成英文は Who gives … のように続きます。Who can ride a bike? の can は声に出します。', '',
                          ])
        active_unit = None
        for number, q in enumerate(exercises, 1):
            if q['unit'] != active_unit:
                active_unit = q['unit']
                lines.extend([f"## {UNITS[active_unit]}", ''])
            heading = '###'
            review_mark = ' ［要見直し］' if q.get('needsReview') else ''
            lines.extend([f"{heading} {number:02}　{q['focus']}{review_mark}", '', q['ja'], '', f"**{q['en']}**", ''])
            if q.get('base'):
                lines.extend([f"元の文：{q['base']}", ''])
            labels = {'question-marker': '疑問主部１', 'support': '助述部', 'there': '主部（仮）'}
            lines.extend(['| ' + ' | '.join(labels.get(role, role.replace('疑問主部＝', '疑問主部１＝')) for role, _, _ in q['blocks']) + ' |',
                          '| ' + ' | '.join('---' for _ in q['blocks']) + ' |',
                          '| ' + ' | '.join(japanese for _, _, japanese in q['blocks']) + ' |',
                          '| ' + ' | '.join(text or '（発音なし）' for _, text, _ in q['blocks']) + ' |', ''])
            if q.get('note'):
                lines.extend([q['note'], ''])
        (docs_dir / filename).write_text('\n'.join(lines), encoding='utf-8')
    comparison = ['# いつもの動き・今の動き・過去の動き・現在完了', '',
                  '話し手の「今」を基準にします。現在形をすべて「今の動作」と解釈せず、動作と状態を分けます。', '',
                  '| いつもの動き | 今の動き（今の状態） | 過去 | 現在完了（今につながる） |', '| --- | --- | --- | --- |']
    for key in ('go', 'swim', 'read', 'write', 'give', 'make'):
        family = next(q['contrastFamily'] for q in rows if q['group'] == key and q['meaning'] == 'routine')
        forms = {q['meaning']: q for q in rows if q.get('contrastFamily') == family}
        comparison.append('| ' + ' | '.join(forms[mode]['en'] for mode in ('routine', 'ongoing', 'past', 'experience')) + ' |')
    comparison.extend(['', '## 状態を述べる文', '',
                       'like・love・want・need・liveなどの文や、be＋名詞・形容詞の文は、そのまま現在の状態を述べます。今回は機械的に進行形にしません。', '',
                       '## 絵の共通ルール', '',
                       '- 吹き出しの先は話し手一人に向ける。主語が I なら、友達と一緒にいる場面でも、吹き出しの外では話し手だけを描く。',
                       '- 主語が we なら、吹き出しの外で話し手の隣に「私たち」の仲間を並べる。仲間は口を閉じ、話し手と同じ方を向く。We give her a flower. なら、花を渡す二人が並び、受け取る子は吹き出しの中だけに登場する。',
                       '- 花を渡す場面で受け手が us のときは、花を受け取る二人を吹き出しの外にも並べる。話すのは星の髪飾りの女の子だけ。',
                       '- you や your で相手を指すときは、星の髪飾りの女の子が聞き手になる。「あなたたち」では紫の服の女の子も聞き手に加わる。they は話し手を含まない第三者のグループを指す。',
                       '- 吹き出しは直角の四隅と三角の突起を保つ。枠線と背景の色は変更可。現在は話し手の右、過去は左。進行は左に同じ高さ・濃さの4本線、話し手は真下からやや上を見る。経験は左の場面から話し手に向けて4本線が低く薄くなる。',
                       '- 単語だけで一意に決まらない関係は、話し手・聞き手・指さし・持ち主の名札で補う。',
                       '- 持ち主を表すときは your bag や his name のように名詞と組み合わせる。所有代名詞を単独で使う問題は出さない。', '',
                       '各例文のsceneに描画用の人物関係・時間の目印を保存しています。', ''])
    (docs_dir / 'action-state-contrasts.md').write_text('\n'.join(comparison), encoding='utf-8')
