'use strict';

const levelGuides = {
  1: {
    summary: '「だれが」「どうする・どんな人・どんなようす」を組み立てます。',
    introduction: 'まず主語をえらび、真ん中を飛ばして述語をえらびます。次に、述語と同じ記号の助述部をえらびましょう。「（→）泳ぐ」なら「（→）する」、「（＝）生徒」なら「（＝）である」です。「泳ぐ」「ねる」「座る」や「好き」「ほしい」には「（→）する」を使います。「生徒です」「元気です」「ここにいます」のように、どんな人か、どんなようすか、どこにいるかを伝えるときは「（＝）である」を使います。',
    examples: [{ id: 'intro-swim-i', heading: '（→）する', picture: 'scene' },
      { id: 'intro-student', heading: '（＝）である', picture: 'scene' }],
    note: '灰色の（do）（does）（did）は、文のしくみを示す目印です。英文には書かず、声にも出しません。先頭の There は「ほら、いる・あるのは」の合図です。is・are は「（＝）である」、was は「（＝）であった」です。There is a cat. なら、あとに続く a cat で猫を紹介します。日本語では「猫がいます」と言います。',
  },
  2: {
    summary: '同じ「乗る」でも、ふだんのこと、過去のこと、今につながる経験で助述部が変わります。',
    introduction: 'レベル２からは、述語の（→）や（＝）が出ない問題もあります。記号がないときは、どちらだったか思い出してみましょう。自転車に乗る習慣、過去の出来事、今につながる経験の3つは、どれも述語が「乗る」です。絵の中の出来事と話し手の「今」を見くらべて、助述部を「する」「した」「もっている」からえらびましょう。最後に対象や場所・時を入れます。',
    examples: [{
      id: 'tense-bicycle',
      heading: '現在形　ふだんすること（→）',
      explanation: '「乗る（ride）」は一般動詞です。「好き（like）」「ほしい（want）」のように気持ちを表す一般動詞にも（→）を使います。',
      practice: 'ふだんは「（→）する」＋「乗る」で “I ride a bike.” 今まさに乗っていれば「（＝）である」＋「乗っている」で “I am riding a bike.” です。',
    }, {
      id: 'tense-bicycle-past',
      heading: '過去形　そのときにしたこと（→）',
      picture: 'scene',
      explanation: '「（→）した」＋「乗る」で “I rode a bike.” 左の絵は、自転車に乗ったときの場面です。',
    }, {
      id: 'tense-bicycle-experience',
      heading: '現在完了　したことが今につながる（〜）',
      picture: 'scene',
      explanation: '左の出来事から今の話し手へ、4本の線が続いています。乗った経験を今ももっているので「（〜）もっている」をえらびます。答えの “I have ridden a bike.” では「乗る」が「乗った（ridden）」に変わります。',
    }, {
      id: 'build-be-noun-1',
      heading: '状態を表す文（＝）',
      explanation: '「何者か」や「どんなようすか」を伝えるときに、am・is・are などの be 動詞を使います。',
      practice: '今は「（＝）である」＋「生徒」で “I am a student.” 去年なら「（＝）であった」＋「生徒」で “I was a student last year.” 英語では am が was に変わります。',
    }],
    note: '灰色の（do）（does）は現在、（did）は過去の目印です。英文には書かず、声にも出しません。現在完了の助述部は「（〜）もっている」です。英語では I や We に have、He や She に has が続き、その後ろに過去分詞を置きます。「花に水をやって、今はもう水やりが済んでいる」という結果も、この形で伝えられます。',
  },
  3: {
    summary: '話し手の気持ちや判断、打ち消し、回数を助述部に加えます。',
    introduction: '「自転車に乗る」に「できる」を加えると、「自転車に乗れる」になります。このアプリでは、その「程度」を吹き出しの先にいる話し手の表情やしぐさで表します。話し手の顔と手をよく見て、助述部に入れることばをえらびましょう。',
    examples: [{
      id: 'level2-11',
      heading: '少し迷った顔 → 〜するかもしれない（might）',
      explanation: '女の子がほおに手を当て、少し迷った顔をしています。「自転車に乗るかもしれないけど、まだ分からない」という気持ちです。',
      picture: 'scene',
    }, {
      id: 'level2-01',
      heading: '自信のある笑顔 → 〜できる（can）',
      picture: 'speaker',
      explanation: '女の子がにっこり笑って親指を立てています。「大丈夫、私にできるよ」という気持ちです。',
    }, {
      id: 'level2-04',
      heading: 'やさしい笑顔 → 〜したほうがいい（should）',
      picture: 'speaker',
      explanation: '男の子がやさしく笑って、相手に手のひらを差し出しています。「手を洗っておくといいよ」とすすめています。',
    }, {
      id: 'level2-03',
      heading: '真剣な顔 → 〜しなければならない（must）',
      picture: 'speaker',
      explanation: '女の子が真剣な顔で人さし指を立てています。「図書館では静かにしようね」と、守るべき決まりを伝えています。',
    }, {
      id: 'level2-10',
      heading: '親指を立てて首を横に振る → 〜できない（cannot / can’t）',
      picture: 'scene',
      explanation: '親指は can、軽く眉を寄せて首を横に振るのは not の合図です。この文では always もあるので、「いつもうれしくいられるわけではない」という意味になります。',
    }, {
      heading: '人さし指を立てて首を横に振る → 〜してはいけない（must not）',
      portrait: 'assets/character-materials/modal-speakers/girl-must-not.webp',
      explanation: '人さし指は守るべき決まりを表します。そこに首振りを加えると「してはいけない」という決まりになります。',
      en: 'We must not run in the library.',
      ja: '私たちは図書館で走ってはいけません。',
      parts: [
        { role: 'S', en: 'We', text: '私たち' },
        { role: '助動詞＋否定', en: 'must not', text: '〜してはいけない' },
        { role: '述語', en: 'run', text: '走る' },
        { role: '場所', en: 'in the library', text: '図書館で' },
      ],
    }, {
      heading: '首を横に振る → 打ち消し（not）',
      explanation: 'レベル２で声に出さなかった「（→）した」が、not と組んで did として現れます。そのため述語は ate ではなく eat の形にもどります。助述部の選択肢には肯定と否定の両方が出るので、話し手が首を横に振っているかを見てえらびましょう。「（＝）〜ではない」の is not や「（〜）もっていない」の have not・has not も、同じ助述部の欄に入ります。',
      en: 'He did not eat a rice ball.',
      ja: '彼はおにぎりを食べませんでした。',
      parts: [
        { role: 'S', en: 'He', text: '彼' },
        { role: '否定', en: 'did not', text: '〜しなかった' },
        { role: '述語', en: 'eat', text: '食べる' },
        { role: 'P1', en: 'a rice ball', text: 'おにぎり' },
      ],
    }],
    note: 'このレベルでも、主語→述語を先に決めてから助述部をえらびます。「よく読む」などの文では、助述部１に「（→）する」、その下の助述部修飾に「よく」を入れます。この「（→）する」は英文では声に出しません。助述部が２つあるときは、述語のあとに助述部１、修飾、助述部２の順にえらびます。must be のような文では、助述部２の be は「（＝）である」です。',
  },
  4: {
    summary: '知っている文を使って、相手にたずねます。',
    introduction: '話し手のそばの「？」は「かどうか」の合図です。吹き出しの中に「？」があれば、その場所や人、物、ようすなどをたずねます。疑問主部１で聞き方を選び、一緒に前へ出ることば（どんな＋くだもの、どの＋本、どう＋大きい など）があるときだけ疑問主部２に入れます。疑問文では助述部１が主語の前へ出て、元の席は「空席」として残ります。えらぶ順番は、疑問主部 → 主語 → 述語 → 助述部 → 残りの欄です。述語の記号がないときは、どの助述部が合うか考えましょう。使わない欄は空けておきましょう。',
    examples: [{
      heading: '「何を？」と聞く文の作り方',
      explanation: '「何を？」を表す what を疑問主部１へ。1語だけで聞く文では疑問主部２は使わず、主語（I）と述語（buy）を決めてから助述部（この文では can）をえらびます。do・does（「（→）する」）や did（「（→）した」）も助述部に入ります。',
      startingOrder: 'I can buy [what]',
      en: 'What can I buy?',
      ja: '私は何を買えますか？',
      parts: [
        { role: '疑問主部＝P1', en: 'What', text: 'なに（何）' },
        { role: 'support', en: 'can', text: '〜できる' },
        { role: 'S', en: 'I', text: '私' },
        { role: '述語', en: 'buy', text: '買う' },
      ],
    }, {
      heading: 'ことばを連れて先頭へ出るとき（疑問主部１・２）',
      explanation: '「どんなくだもの？」なら、上の疑問主部１に what、その下の疑問主部２に fruits（くだもの）を置きます。疑問主部２は、一緒に前へ出ることばがあるときだけ表示されます。',
      startingOrder: 'You like [what fruits]',
      en: 'What fruits do you like?',
      ja: 'あなたはどんなくだものが好きですか？',
      parts: [
        { role: '疑問主部＝P1', en: 'What', text: 'なに（何）' },
        { role: '疑問主部２', en: 'fruits', text: 'くだもの' },
        { role: '疑問の支え', en: 'do', text: 'する' },
        { role: 'S', en: 'you', text: 'あなた' },
        { role: '述語', en: 'like', text: '好き' },
      ],
    }, {
      heading: '「はい・いいえ」で答えられる文',
      explanation: 'はい・いいえで答える質問は、先頭で「かどうか」を選びます。灰色の（whether）は「かどうか」を表す練習用の目印です。英文には書かず、声にも出しません。この文は Are から読みます。',
      en: 'Are you a student?',
      ja: 'あなたは生徒ですか？',
      parts: [
        { role: 'question-marker', en: '', text: 'かどうか' },
        { role: 'support', en: 'Are', text: 'である' },
        { role: 'S', en: 'you', text: 'あなた' },
        { role: '述語', en: 'a student', text: '生徒' },
      ],
    }, {
      heading: '助述部が２つあるとき',
      explanation: '主語の前へ出るのは助述部１の can だけです。「いつも」と助述部２の be は、主語のあとの空席のところに残ります。',
      startingOrder: 'You can always be happy.',
      en: 'Can you always be happy?',
      ja: 'あなたはいつもうれしい気持ちでいられますか？',
      parts: [
        { role: 'question-marker', en: '', text: 'かどうか' },
        { role: '助動詞', en: 'Can', text: '〜できる' },
        { role: 'S', en: 'you', text: 'あなた' },
        { role: '頻度', en: 'always', text: 'いつも' },
        { role: 'be', en: 'be', text: 'である' },
        { role: '述語', en: 'happy', text: 'うれしい' },
      ],
    }, {
      id: 'level3-04',
      heading: '誰が、どんなふうにたずねている？',
      picture: 'scene',
      explanation: '話し手の男の子が親指を立てています。レベル３と同じ「できる」の合図です。そばに「？」があるので、「かどうか」のあとに Can を置きます。',
    }],
    questionWords: [
      ['what', 'なに（何）', 'What can I buy?', '私は何を買えますか？'],
      ['who', 'だれ（誰）', 'Who gives you a sticker at school?', '学校で、だれがあなたにシールをくれますか？'],
      ['who', 'だれに', 'Who did he call yesterday?', '彼は昨日だれに電話しましたか？'],
      ['whose', 'だれの', 'Whose book is this?', 'これはだれの本ですか？'],
      ['when', 'いつ（何時）', 'When do you clean your room?', 'あなたはいつ自分の部屋をそうじしますか？'],
      ['where', 'どこ（何処）', 'Where do you play soccer?', 'あなたはどこでサッカーをしますか？'],
      ['why', 'なぜ（何故）', 'Why are you happy?', 'あなたはなぜうれしいのですか？'],
      ['which', 'どれ・どの', 'Which book do you want?', 'あなたはどの本がほしいですか？'],
      ['how', 'どう', 'How do you make a paper hat?', 'あなたは紙のぼうしをどうやって作りますか？'],
    ],
    note: '「だれが」と聞くときは Who が主語です。Who gives … では、練習で黙助述部の「（→）する」を入れます。英文では Who の次に gives が来ます。Who can ride a bike? の can は声に出します。Who が主語の文では助述部が前へ出ないので、空席はできません。',
  },
};

function createLevelGuide({ $, esc, levels, examplesById, state, getQ, usingLists, save, stopSpeech,
                            practiceParts, renderPartGroups, seatTitle, illustratedScene, sceneArtwork }) {
  const levelGuide = $('levelGuide');
  let guideLevel = null, guideForFirstVisit = false;
  function maybeOpenLevelGuide() {
    if ($('lessonDrawer').open || $('exercise').hidden) return;
    const level = state.level;
    if (levelGuide.open && guideLevel !== level) levelGuide.close();
    if (!levelGuide.open && !state.seenGuides.includes(level)) openLevelGuide(true);
  }
  function openLevelGuide(firstVisit) {
    const level = levels.find(level => level.id === state.level);
    const guide = levelGuides[level.id];
    guideLevel = level.id;
    guideForFirstVisit = firstVisit;
    $('guideTitle').textContent = level.label;
    $('guideSummary').textContent = guide.summary;
    $('guideIntroduction').textContent = guide.introduction ?? '';
    $('guideIntroduction').hidden = !guide.introduction;
    $('guideNote').textContent = guide.note;
    $('guideQuestionWords').hidden = !guide.questionWords;
    $('guideQuestionExamples').innerHTML = (guide.questionWords ?? []).map(([word, meaning, en, ja]) => `
      <div>
        <dt><strong lang="en">${esc(word)}</strong> <span class="muted">${esc(meaning)}</span></dt>
        <dd><span class="guide-sentence" lang="en">${esc(en)}</span><span class="muted">${esc(ja)}</span></dd>
      </div>`).join('');
    $('guideExamples').innerHTML = guide.examples.map(example => {
      const q = example.id ? examplesById.get(example.id) : example;
      const source = q.parts ?? Construction.answerCardsFor(q);
      const parts = practiceParts(source, q);
      const pictureClass = example.picture === 'speaker' ? ' guide-illustration-speaker' : '';
      return `<figure class="guide-example">
        <figcaption>
          ${example.heading ? `<h3>${esc(example.heading)}</h3>` : ''}
          ${example.portrait ? `<div class="guide-illustration"><img src="${esc(example.portrait)}" alt="人さし指を立て、首を横に振る話し手"></div>` : ''}
          ${example.picture && q.image ? `
            <div class="guide-illustration${pictureClass}">
              ${example.picture === 'scene' ? illustratedScene(q) : sceneArtwork(`<img src="${esc(q.image)}" alt="${esc(q.imageAlt)}" width="860" height="644">`, q)}
            </div>` : ''}
          ${example.explanation ? `<p class="guide-explanation">${esc(example.explanation)}</p>` : ''}
          ${example.startingOrder ? `<span class="guide-starting-order"><span lang="en">${esc(example.startingOrder)}</span> →</span>` : ''}
          <span class="guide-sentence" lang="en">${esc(q.en)}</span><span class="muted">${esc(q.ja)}</span>
        </figcaption>
        <div class="guide-parts">${renderPartGroups(parts, ({ role, label, en, text, seat }) => seat ? `
          <div class="answer-part guide-part guide-seat" title="${seatTitle}"><span class="answer-label">空席</span></div>` : `
          <div class="answer-part guide-part" data-role="${esc(role)}">
            <span class="answer-label">${esc(label)}</span>
            <span class="answer-ja">${esc(Construction.partLabel(q, role, text))}</span>
            ${en ? `<span lang="en">${esc(en)}</span>` : renderSilentHint(q, parts, role, text)}
          </div>`)}</div>
        ${example.practice ? `<p class="guide-practice">${esc(example.practice)}</p>` : ''}
      </figure>`;
    }).join('');
    $('guideContinue').textContent = firstVisit ? 'はじめる' : '練習にもどる';
    levelGuide.setAttribute('closedby', firstVisit ? 'none' : 'closerequest');
    stopSpeech();
    if (!levelGuide.open) levelGuide.showModal();
    $('guideContent').scrollTop = 0;
    $('openGuide').setAttribute('aria-expanded', 'true');
  }
  $('openGuide').addEventListener('click', () => openLevelGuide(false));
  levelGuide.addEventListener('submit', () => {
    if (guideForFirstVisit && !state.seenGuides.includes(guideLevel)) {
      state.seenGuides.push(guideLevel);
      save();
    }
  });
  levelGuide.addEventListener('cancel', event => {
    if (guideForFirstVisit) event.preventDefault();
  });
  levelGuide.addEventListener('keydown', event => {
    if (guideForFirstVisit && event.key === 'Escape') event.preventDefault();
  });
  levelGuide.addEventListener('close', () => {
    if (levelGuide.open) return;
    $('openGuide').setAttribute('aria-expanded', 'false');
    const target = guideForFirstVisit
      ? (usingLists() ? $('slots') : $('slots').querySelector('.slot:enabled'))
      : $('openGuide');
    target?.focus({ preventScroll: true });
  });
  return { maybeOpenLevelGuide };
}
