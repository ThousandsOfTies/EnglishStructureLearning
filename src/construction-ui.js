'use strict';

(() => {
  const DATA = JSON.parse(document.getElementById('curriculum').textContent);
  const { images: ILLUSTRATIONS, details } = JSON.parse(document.getElementById('illustrations').textContent);
  for (const q of DATA.examples) {
    const illustration = ILLUSTRATIONS[q.id];
    if (illustration) {
      const revision = illustration.revision ? `?v=${encodeURIComponent(illustration.revision)}` : '';
      q.image = illustration.file + revision;
      q.imageAlt = illustration.alt;
      q.imageQuestionMark = illustration.questionMark;
      q.imageSpeakerPose = illustration.speakerPose;
      q.imageSpeakerPlacement = illustration.speakerPlacement;
      q.pictureDetail = details[illustration.detail];
      q.handwriting = illustration.handwriting;
      q.wordCardOrigin = illustration.wordCardOrigin;
      q.letterCards = illustration.letterCards;
      q.subjectPointer = illustration.subjectPointer;
      q.wordBookOrigin = illustration.wordBookOrigin;
      q.detailSide = illustration.detailSide ?? 'right';
      q.pictureFrequency = illustration.frequencyPattern;
      q.perfectTrail = illustration.perfectTrail;
    }
  }
  const KEY = 'construction-workshop-original-v1', VOICE_KEY = 'sentence-workshop-voice-v1';
  const SPEED_KEY = 'construction-workshop-speech-speed-v1';
  const speechRates = { normal: 1, slow: .6 };
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const labels = { S: '主語', support: '助述部', predicate: '述語', P1: '対象１', P2: '対象２', place: '場所', time: '時',
    'question-marker': '疑問主部１', 疑問主部２: '疑問主部２', there: '主部（仮）' };
  const levelGuides = {
    1: {
      summary: '「だれが」「どうする・どんな人・どんなようす」を組み立てます。',
      introduction: '泳ぐ人と、泳いでいる人について話す人を見てみよう。',
      examples: [{ id: 'intro-swim-i', heading: 'する', picture: 'scene' },
        { id: 'intro-student', heading: 'である', picture: 'scene' }],
      note: '先頭の There は「ほら、いる・あるのは」の合図です。is・are は「である」、was は「であった」です。There is a cat. なら、あとに続く a cat で猫を紹介します。日本語では「猫がいます」と言います。',
    },
    2: {
      summary: '英語の文には、大きく分けて、働きかけを表す文と、状態を表す文があります。',
      introduction: '「私は木の葉にさわります」なら、主語のカードは「私」、対象のカードは「木の葉」です。英語が with Mom なら、with の意味も入れて「お母さんと」にします。',
      examples: [{
        id: 'tense-bicycle',
        heading: '働きかけを表す文',
        explanation: '「何をするか」を伝える文です。述語には「乗る（ride）」のような一般動詞を使います。',
        practice: 'ふだんは「する」＋「乗る」で “I ride a bike.” 今まさに乗っていれば “I am riding a bike.” です。',
      }, {
        id: 'tense-bicycle-past',
        heading: '過去形　そのときにしたこと',
        picture: 'scene',
        explanation: '「した」＋「乗る」で “I rode a bike.” 左の絵は、自転車に乗ったときの場面です。',
      }, {
        id: 'tense-bicycle-experience',
        heading: '現在完了　したことが今につながる',
        picture: 'scene',
        explanation: '「もっている」＋「乗った」で “I have ridden a bike.” 自転車に乗った経験を、今ももっています。4本の線が、左の出来事から今の話し手へ続きます。',
      }, {
        id: 'build-be-noun-1',
        heading: '状態を表す文',
        explanation: '「何者か」や「どんなようすか」を伝えるときに、am・is・are などの be 動詞を使います。',
        practice: '今は「である」＋「生徒」で “I am a student.” 去年なら「であった」＋「生徒」で “I was a student last year.” 英語では am が was に変わります。',
      }],
      note: '現在完了の助述部は「もっている」です。英語では I や We に have、He や She に has が続き、その後ろに過去分詞を置きます。「花に水をやって、今はもう水やりが済んでいる」という結果も、この形で伝えられます。',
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
        explanation: 'レベル２で声に出さなかった「した」が、not と組んで did として現れます。そのため述語は ate ではなく eat の形にもどります。「〜していない」の is not や「〜したことがない」の have not も、同じ助述部の欄に入ります。',
        en: 'He did not eat a rice ball.',
        ja: '彼はおにぎりを食べませんでした。',
        parts: [
          { role: 'S', en: 'He', text: '彼' },
          { role: '否定', en: 'did not', text: '〜しなかった' },
          { role: '述語', en: 'eat', text: '食べる' },
          { role: 'P1', en: 'a rice ball', text: 'おにぎり' },
        ],
      }],
      note: '「よく読む」などの文では、助述部１に「する」、その下の助述部修飾に「よく」を入れます。この「する」は英文では声に出しません。助述部が２つあるときは、助述部１、修飾、助述部２の順にえらびます。must be のような文では、助述部２の be は「である」です。',
    },
    4: {
      summary: '知っている文を使って、相手にたずねます。',
      introduction: '話し手のそばの「？」は「かどうか」の合図です。吹き出しの中に「？」があれば、その場所や人、物、ようすなどをたずねます。疑問主部１で聞き方を選び、一緒に前へ出ることば（どんな＋くだもの、どの＋本、どう＋大きい など）があるときだけ疑問主部２に入れます。疑問文では助述部１が主語の前へ出て、元の席は「空席」として残ります。使わない欄は空けておきましょう。',
      examples: [{
        heading: '「何を？」と聞く文の作り方',
        explanation: '「何を？」を表す what を疑問主部１へ。1語だけで聞く文では疑問主部２は使わず、次の助述部（この文では can）へ進みます。do・does（「する」）や did（「した」）もここに入ります。',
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
        explanation: '「どんなくだもの？」「どの本？」「どれくらい大きい？」のように、what・which・how が後ろのことばを連れて先頭へ出るときは、疑問主部１と疑問主部２に並べて置きます。',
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
        explanation: 'はい・いいえで答える質問は、先頭で「かどうか」を選びます。このカードは練習用の目印です。英文では次の助述部 Are から書き、Are から読みます。',
        en: 'Are you a student?',
        ja: 'あなたは生徒ですか？',
        parts: [
          { role: 'question-marker', en: '(whether)', text: 'かどうか' },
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
          { role: 'question-marker', en: '(whether)', text: 'かどうか' },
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
        ['when', 'いつ（何時）', 'When do you clean your room?', 'あなたはいつ自分の部屋をそうじしますか？'],
        ['where', 'どこ（何処）', 'Where do you play soccer?', 'あなたはどこでサッカーをしますか？'],
        ['why', 'なぜ（何故）', 'Why are you happy?', 'あなたはなぜうれしいのですか？'],
        ['which', 'どれ・どの', 'Which book do you want?', 'あなたはどの本がほしいですか？'],
        ['how', 'どう', 'How do you make a paper hat?', 'あなたは紙のぼうしをどうやって作りますか？'],
      ],
      note: '「だれが」と聞くときは Who が主語です。Who gives … では、練習で黙助述部の「する」を入れます。英文では Who の次に gives が来ます。Who can ride a bike? の can は声に出します。Who が主語の文では助述部が前へ出ないので、空席はできません。',
    },
  };
  const compactChoices = window.matchMedia('(max-width: 720px)');
  function roleLabel(role) {
    const [prefix, target] = role.split('＝');
    const head = prefix === '疑問主部' ? '疑問主部１' : prefix;
    return target ? `${head}（${labels[target] || target}）` : labels[role] || role;
  }
  function labelParts(parts, q) {
    const frame = q.frame ?? examplesById.get(q.derivedFrom)?.frame;
    const support = parts.filter(part => part.role !== '頻度' && Construction.isSupportRole(part.role));
    const numberedSupport = support.length > 1 || parts.some(part => part.role === '頻度');
    return parts.map(part => {
      if (part.role === 'S' && q.group === 'pronouns-object') {
        return { ...part, label: q.slots.S.en === 'The girl in yellow' ? '見る人（服の色）' : '見る人' };
      }
      if (frame === 'object-description' && q.group === 'make') {
        if (part.role === 'P1') return { ...part, label: '気持ちが変わる人' };
        if (part.role === 'P2') return { ...part, label: 'その人の気持ち' };
      }
      if (part.role === 'P2' && frame === 'object-method') return { ...part, label: 'どんな方法で' };
      if (part.role === 'P2' && (part.en?.startsWith('with ') || part.en === 'by myself')) {
        return { ...part, label: 'だれと・ひとりで' };
      }
      if (part.role === 'P2' && part.en === 'together') return { ...part, label: 'どのように' };
      if (part.role === 'P2' && frame === 'object-purpose' && part.en) return { ...part, label: '何のために' };
      if (part.role === '頻度') return { ...part, role: 'support', label: '助述部修飾', modifier: true };
      const index = support.indexOf(part);
      if (index < 0) return { ...part, label: roleLabel(part.role) };
      const number = numberedSupport ? (index + 1).toLocaleString('ja-JP-u-nu-fullwide') : '';
      return { ...part, role: 'support', label: labels.support + number };
    });
  }
  function renderPartGroups(parts, renderPart) {
    const groups = [];
    for (const part of parts) {
      const previous = groups.at(-1);
      if (part.role === 'support' && previous?.[0].role === 'support') previous.push(part);
      else groups.push([part]);
    }
    return groups.map(group => {
      if (group.length === 1) return renderPart(group[0]);
      const columns = Math.max(1, group.filter(part => !part.modifier).length);
      const cells = group.map(part => part.modifier
        ? `<div class="support-modifier">${renderPart(part)}</div>`
        : renderPart(part)).join('');
      return `<div class="support-group" style="--support-columns:${columns}" role="group" aria-label="${labels.support}">${cells}</div>`;
    }).join('');
  }
  const seatTitle = '助述部１が主語の前へ出たあとの、元の席';
  // The seat joins the support group after it, so いつも hangs below the seat.
  function practiceParts(parts, q, showSeat = true) {
    const labeled = labelParts(parts, q);
    const subject = showSeat ? Construction.seatAfter(parts.map(part => part.role)) : -1;
    if (subject >= 0) labeled.splice(subject + 1, 0, { seat: true, role: 'support', label: '空席' });
    return labeled;
  }
  function choicePrompt(label) {
    if (compactChoices.matches) return label;
    return `${label}を選んでね`;
  }
  let saved = null, savedVoice = '', speechSpeed = 'normal', storageOK = true;
  try { saved = JSON.parse(localStorage.getItem(KEY)); savedVoice = JSON.parse(localStorage.getItem(VOICE_KEY))?.voiceURI || ''; }
  catch (error) { if (error.name !== 'SyntaxError') storageOK = false; }
  saved = Construction.migrateProgress(DATA, saved);
  const restored = Construction.restore(DATA, saved);
  const hasSavedLevels = saved?.version === 2 && Array.isArray(saved.levels);
  const sceneThemes = [{ id: 'all', label: 'すべての場面' }, ...DATA.themes];
  const examplesById = new Map(DATA.examples.map(q => [q.id, q]));
  const completed = new Set(restored.completed);
  const extraLevel2 = saved?.extraLevel2 ?? (examplesById.get(restored.current)?.level === 2 && examplesById.get(restored.current)?.variant > 1);
  const state = {
    current: restored.current, seenGuides: restored.seenGuides,
    levels: hasSavedLevels ? DATA.levels.map(level => level.id).filter(id => saved.levels.includes(id)) : [1],
    group: 'all', search: '',
    extraLevel2,
    standardLevel2: saved?.standardLevel2 ?? !extraLevel2,
    mistakesOnly: saved?.mistakesOnly === true,
    mistakes: Array.isArray(saved?.mistakes) ? [...new Set(saved.mistakes.filter(id => examplesById.has(id)))] : [],
    mode: hasSavedLevels ? restored.mode : 'select',
    courseView: saved?.version === 2 && saved.courseView === 'all' ? 'all' : 'mini',
    sceneTheme: saved?.version === 2 && sceneThemes.some(theme => theme.id === saved.sceneTheme)
      ? saved.sceneTheme : 'all',
    autoSpeak: saved?.version === 2 && saved.autoSpeak === true,
    hideJapanese: saved?.version === 2 && saved.hideJapanese === true,
  };
  const attempts = new Map();
  const selections = new Map();
  let course;
  let selected = null, answerResult = null, speechRun = 0, review = null;
  let speechStatus = '';
  let drag = null, suppressClickUntil = 0;
  let feedbackAudio, feedbackSoundEnd = 0;
  function openTensePictures() {
    const first = DATA.examples.find(q => q.group === 'tense-pictures');
    Object.assign(state, { levels: [first.level], group: first.group, mode: 'select', standardLevel2: false, extraLevel2: true, mistakesOnly: false, courseView: 'all', sceneTheme: 'all' });
    applyFilters(first.id);
  }
  try {
    const savedSpeed = localStorage.getItem(SPEED_KEY);
    if (Object.hasOwn(speechRates, savedSpeed)) speechSpeed = savedSpeed;
  }
  catch { storageOK = false; }
  const hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const getQ = () => examplesById.get(state.current);
  const usingLists = () => !review && state.mode === 'select';
  const fourMode = () => !review && ['listen', 'reply'].includes(state.mode);
  const activityPicks = new Map(), listeningSets = new Map(), visualKeys = new Map();
  const activityKey = () => state.mode + ':' + state.current;
  const cardExercise = () => review || getQ();
  function picks() {
    if (!selections.has(state.current)) selections.set(state.current, {});
    return selections.get(state.current);
  }
  function attempt() {
    const q = cardExercise();
    if (!attempts.has(q.id)) attempts.set(q.id, []);
    return attempts.get(q.id);
  }
  function enabledTargets() {
    return Construction.enabledTargets(getQ(), usingLists() ? Object.keys(picks()) : attempt());
  }
  function targetAllowed(target) { return Boolean(review) || target === '' || enabledTargets().includes(target); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...state, completed: [...completed], version: 2 })); }
    catch { storageOK = false; }
    $('storageStatus').textContent = storageOK ? '' : ' このブラウザーでは保存できません。開いている間は練習できます。';
  }
  function setAutoSpeak(checked) {
    state.autoSpeak = checked;
    const resultOption = $('resultAutoSpeak');
    if (resultOption) resultOption.checked = checked;
    save();
  }
  function setSpeechStatus(text) {
    speechStatus = text;
    const status = $('speechStatus');
    if (status) status.textContent = text;
  }
  let highlightTimers = [];
  function cancelHighlightTimers() {
    highlightTimers.forEach(clearTimeout);
    highlightTimers = [];
  }
  function clearHighlight() {
    cancelHighlightTimers();
    document.querySelector('.answer-part.speaking')?.classList.remove('speaking');
  }
  function stopSpeech() {
    clearHighlight();
    speechRun++;
    if (hasSpeech) {
      setSpeechStatus('');
      speechSynthesis.cancel();
    }
  }
  function checkAnswer(q) {
    const wasCorrect = answerResult === true;
    answerResult = fourMode() ? activityPicks.get(activityKey()) === (state.mode === 'reply' ? q.reply : q.id) :
      usingLists() ? Construction.choicesCorrect(q, picks()) : Construction.isCorrect(cardExercise(), attempt());
    if (answerResult) state.mistakes = state.mistakes.filter(id => id !== q.id);
    else if (!state.mistakes.includes(q.id)) state.mistakes.push(q.id);
    save();
    if (answerResult && !wasCorrect) {
      if (!completed.has(q.id)) {
        completed.add(q.id);
        const lesson = $('lessons').querySelector('[data-lesson][aria-current="true"]');
        lesson?.prepend('✓ ');
        renderCourse(navigation());
        save();
      }
    }
    if (fourMode()) renderActivity(q);
    renderResult(q);
    if (answerResult && !wasCorrect) {
      if (state.autoSpeak && hasSpeech) speak(q.en);
      else playSuccessSound();
      $('result').scrollIntoView({ block: 'nearest' });
    }
  }
  async function playSuccessSound() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      const audio = feedbackAudio ??= new AudioContext();
      if (audio.state !== 'running') await audio.resume();
      const now = audio.currentTime;
      if (audio.state !== 'running' || now < feedbackSoundEnd) return;

      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      tone.connect(envelope);
      envelope.connect(audio.destination);

      const frequencies = [523.25, 659.25];
      const start = now + 0.01;
      const noteSpacing = 0.115;
      const noteLength = 0.108;
      frequencies.forEach((frequency, index) => {
        const onset = start + index * noteSpacing;
        tone.frequency.setValueAtTime(frequency, onset);
        envelope.gain.setValueAtTime(0, onset);
        envelope.gain.linearRampToValueAtTime(0.10, onset + 0.016);
        envelope.gain.linearRampToValueAtTime(0, onset + noteLength);
      });
      feedbackSoundEnd = start + noteSpacing + noteLength;
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
      };
      tone.start(start);
      tone.stop(feedbackSoundEnd);
    } catch {
      // Grading still works when the browser cannot play audio.
    }
  }
  function choose(id) {
    if (!examplesById.has(id)) return;
    stopSpeech(); state.current = id; review = null; selected = null; answerResult = null;
    save(); render();
    $('practicePane').scrollTop = 0;
    if (usingLists() && !document.querySelector('dialog[open]')) {
      $('slots').focus({ preventScroll: true });
    }
  }
  function synchronizeFilters() {
    const choices = $('levelChoices').querySelectorAll('input');
    let checkedCount = 0;
    for (const checkbox of choices) {
      if (checkbox.value === '2') checkbox.checked = state.levels.includes(2) && state.standardLevel2;
      else if (checkbox.value === '2-extra') checkbox.checked = state.levels.includes(2) && Boolean(state.extraLevel2);
      else checkbox.checked = state.levels.includes(Number(checkbox.value));
      if (checkbox.checked) checkedCount++;
    }
    const allLevels = $('allLevels');
    allLevels.checked = checkedCount === choices.length;
    allLevels.indeterminate = checkedCount > 0 && checkedCount < choices.length;
  }
  function navigation() {
    return Construction.coursePosition(course, getQ());
  }
  function completionCount(lessons) {
    return lessons.filter(q => completed.has(q.id)).length;
  }
  function firstUnfinished(lessons) {
    return lessons.find(q => !completed.has(q.id));
  }
  function renderCourse({ lessons, setIndex, index }) {
    const { mini, byTheme, matching, sets } = course;
    $('mistakesOnly').checked = state.mistakesOnly;
    $('miniView').checked = mini;
    $('courseTheme').replaceChildren(...sceneThemes.map(theme => {
      const items = byTheme.get(theme.id);
      return new Option(items.length ? `${theme.label}（${completionCount(items)}/${items.length}問）` : `${theme.label}（0問）`, theme.id);
    }));
    $('courseTheme').value = state.sceneTheme;
    const hasMatches = matching.length > 0;
    $('courseSet').disabled = !mini || !hasMatches;
    const setName = i => 'ミニセット' + (i + 1).toLocaleString('ja-JP-u-nu-fullwide');
    const options = sets.map((set, i) => new Option(`${setName(i)}（${completionCount(set)}/${set.length}問）`, i));
    $('courseSet').replaceChildren(...(hasMatches ? options : [new Option('該当するミニセットなし')]));
    if (hasMatches) $('courseSet').value = setIndex;
    const bar = $('examplePosition');
    bar.max = Math.max(1, lessons.length);
    bar.value = Math.max(1, index + 1);
    bar.disabled = lessons.length < 2;
    showPosition(index + 1, lessons.length);
  }
  function showPosition(position, total) {
    const bar = $('examplePosition');
    const remaining = total - position;
    $('examplePositionText').textContent = position ? `残り ${remaining} 問` : '';
    const description = position ? `${total}問中${position}問目（残り${remaining}問）` : '表示する例文はありません';
    bar.setAttribute('aria-valuetext', description);
    bar.title = description;
  }
  $('examplePosition').addEventListener('input', ({ target }) => {
    showPosition(target.valueAsNumber, Number(target.max));
  });
  $('examplePosition').addEventListener('change', ({ target }) => {
    const lesson = navigation().lessons[target.valueAsNumber - 1];
    if (lesson && lesson.id !== state.current) choose(lesson.id);
  });
  function nextAfterAnswer() {
    if (state.mistakesOnly && answerResult) {
      const next = Construction.practiceCourse(DATA, state).eligible.find(item => item.id !== state.current);
      return next ? { id: next.id, label: '次の復習へ →' } : { label: 'この復習は完了' };
    }
    const { lessons, setIndex, index } = navigation();
    const next = index < 0 ? null : lessons[index + 1];
    if (next) return { id: next.id, label: '次の場面へ →' };
    if (!course.mini) return { label: '次の場面へ →' };
    const unfinished = firstUnfinished(lessons);
    if (unfinished) return { id: unfinished.id, label: 'セットの残りの問題へ →' };
    const nextSet = course.sets[setIndex + 1];
    if (nextSet) return { id: (firstUnfinished(nextSet) || nextSet[0]).id, label: '次のセットへ →' };
    return { label: '次の場面へ →' };
  }
  function updateLessonScrollbar() {
    const list = $('lessons');
    list.classList.toggle('list-fits', list.clientHeight > 0 && list.scrollHeight <= list.clientHeight);
  }
  function renderNav({ lessons, index }) {
    const emptyMessage = state.levels.length ? 'この組み合わせの問題はありません。ほかの場面かレベルをえらんでね。' : 'レベルをえらぶと、例文が表示されます。';
    $('lessons').innerHTML = lessons.length ? lessons.map((q, i) => {
      const heading = q.unit && q.unit !== lessons[i - 1]?.unit
        ? `<h3 class="lesson-unit">${esc(DATA.units[q.unit])}</h3>` : '';
      const reviewMark = q.needsReview ? ' <span class="muted">［要見直し］</span>' : '';
      return `${heading}<button data-lesson="${esc(q.id)}" aria-current="${state.current === q.id}">${completed.has(q.id) ? '✓ ' : ''}${esc(q.ja)}${reviewMark}</button>`;
    }).join('') : `<p class="muted">${emptyMessage}</p>`;
    updateLessonScrollbar();
    $('previous').disabled = index <= 0; $('next').disabled = index < 0 || index >= lessons.length - 1;
  }
  function poolCardHTML(card, i) {
    return `<button class="card ${selected === i ? 'selected' : ''}" data-card="${i}" aria-pressed="${selected === i}" ${review ? 'lang="en"' : ''}>${esc(card.text)}</button>`;
  }
  function eventClock(event, handAngle) {
    const school = event === 'school';
    let band = 'M32 32v30a30 30 0 0 1-25.98-15Z';
    let picture;
    let color;
    let handColor = '#171717';
    if (school) {
      band = 'M32 32 6.02 47a30 30 0 1 1 55.98-15Z';
      color = '#bce0d4';
      picture = `<g stroke="#364a56" stroke-width="1.3" stroke-linejoin="round">
          <path d="M18 18h28v12H18z" fill="#f3cb84"/>
          <path d="M16 18l16-11 16 11Z" fill="#c65c48"/>
          <path d="M29 30v-7h6v7" fill="#766351"/>
          <path d="M21 21h4v4h-4zM39 21h4v4h-4z" fill="#b5e6f4"/>
          <circle cx="32" cy="15" r="3.1" fill="white"/><path d="M32 13v2h1.6" fill="none"/>
        </g>`;
    } else if (event === 'craft') {
      band = 'M2 32a30 30 0 0 1 60 0Z';
      color = '#f6d7ae';
      picture = `<g stroke-linecap="round" stroke-linejoin="round">
        <path d="m20 25 24-15-10 11-12 6M20 13l24 14-14-4-10-8" fill="#cedee2" stroke="#354958" stroke-width="1.6"/>
        <g fill="#fff6e6" stroke="#a63d32" stroke-width="3">
          <ellipse cx="17" cy="12" rx="4.5" ry="3.5" transform="rotate(24 17 12)"/>
          <ellipse cx="17" cy="27" rx="4.5" ry="3.5" transform="rotate(-24 17 27)"/>
        </g>
        <circle cx="29" cy="19" r="1.7" fill="#354958"/>
      </g>`;
    } else if (event === 'night') {
      band = 'M32 32 6.02 47a30 30 0 0 1 25.98-45Z';
      color = '#293e68';
      handColor = '#fff9e8';
      picture = `<path d="M22 9a9 9 0 1 0 5 15A10 10 0 0 1 22 9Z" fill="#ffda77"/>
        <path d="m8 26 1 2.3 2.5.8-2.5.9L8 32l-.9-2-2.1-.9 2.1-.8Z" fill="#fff3bd"/>`;
    } else if (event === 'lunch') {
      band = 'M32 32 17 6.02a30 30 0 0 1 30 0Z';
      color = '#ffe491';
      picture = `<g stroke-linejoin="round">
        <rect x="13" y="36" width="38" height="17" rx="5" fill="#c94e39" stroke="#69392c" stroke-width="1.5"/>
        <rect x="16" y="38" width="18" height="12" rx="3" fill="#fffaf0"/>
        <circle cx="25" cy="44" r="3" fill="#c53e37"/>
        <rect x="36" y="39" width="11" height="5" rx="2" fill="#ffd05c"/>
        <path d="M36 49q-2-5 2-5 2-3 4 0 4-1 3 5Z" fill="#468455"/>
      </g>`;
    } else if (event === 'breakfast') {
      color = '#ffe491';
      picture = `<g transform="rotate(-12 18 46)" stroke-linejoin="round">
        <path d="M10 43c-5-6 2-9 9-9s12 4 8 9l-1 10H11Z" fill="#d48b41" stroke="#693e25" stroke-width="1.6"/>
        <path d="M13 42c-3-3 1-5 6-5s8 2 5 5l-.7 8H14Z" fill="#ffdb93"/>
        <rect x="16" y="41" width="6" height="4" rx="1" fill="#fff2aa"/>
      </g>`;
    } else {
      color = '#f4aa81';
      picture = `<ellipse cx="20.5" cy="47" rx="12" ry="7.2" fill="#fff9ef" stroke="#4e382c" stroke-width="1.4"/>
          <ellipse cx="20.5" cy="46.6" rx="10" ry="5.1" fill="#9d4518"/>
          <path d="M11 46q0-3 2.7-3.3 1.2-2.8 4-2 2.9-1.5 4.1 1.3 2.5.5 1.6 2.8-1.3 3.2-6.5 3.6-5.6.3-5.9-2.4Z" fill="#fffdf4" stroke="#b4a087" stroke-width=".7"/>
          <path d="m23 46 3-.8 1.1 2.2-3.2.8Z" fill="#ffab35"/>
          <circle cx="21" cy="49" r="1.1" fill="#efc16a"/>`;
    }
    return `<svg class="event-clock" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="white"/>
      <path d="${band}" fill="${color}"/>
      ${picture}
      <path d="m31 32 2-1-1 27Z" fill="${handColor}" transform="rotate(${handAngle} 32 32)"/>
      <circle cx="32" cy="32" r="1.5" fill="#171717"/>
      <circle cx="32" cy="32" r="30" fill="none" stroke="#163745" stroke-width="1.6"/>
    </svg>`;
  }
  function calendarFor(time) {
    const hours = { 'at six': 6, 'at seven': 7, 'at eight': 8 };
    if (Object.hasOwn(hours, time)) {
      const hour = hours[time];
      return `<span class="scene-clock" role="img" aria-label="${hour}時の時計">${hour}:00</span>`;
    }
    const sundaySun = `<svg class="sunday-sun" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 3v5m0 32v5M3 24h5m32 0h5M9 9l4 4m22 22 4 4M9 39l4-4m22-22 4-4" fill="none" stroke="#f4a518" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="24" cy="24" r="11" fill="#ffda43" stroke="#eda018" stroke-width="2"/>
    </svg>`;
    const symbols = { 'last night': ['🌙', '昨夜'], 'on Sundays': [sundaySun, '日曜日'], 'on Saturdays': ['🪐', '土曜日'], when: ['?', 'いつ'] };
    if (Object.hasOwn(symbols, time)) {
      const [symbol, label] = symbols[time];
      return `<span class="day-calendar" role="img" aria-label="${label}のカレンダー"><b class="calendar-symbol">${symbol}</b></span>`;
    }
    if (time === 'since April' || time === 'since this morning') {
      const april = time === 'since April';
      const start = april ? '<text x="16" y="33" text-anchor="middle" font-size="16" font-weight="bold" fill="#613728">4月</text>'
        : '<path d="M5 33a11 11 0 0 1 22 0" fill="#ffc644"/><path d="M2 34h28m-14-17v-5m-9 9-4-3m22 3 4-3" stroke="#c47c1c" stroke-width="2.5"/>';
      return `<span class="day-calendar routine-calendar" role="img" aria-label="${april ? '4月' : 'けさ'}から今まで続く矢印"><b class="routine-cue" aria-hidden="true"><svg viewBox="0 0 64 64">
        ${start}<image href="assets/calendar/earth.png" x="35" y="15" width="27" height="27"/>
        <path d="M8 44v4h41m-6-5 6 5-6 5" fill="none" stroke="#aa552a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg></b></span>`;
    }
    const routineCues = {
      'when you made a wish': ['🌠', '夜空を流れる星'],
      'when you make a wish': ['🌠', '夜空を流れる星'],
      'on sports day': ['🏳️🏃', '旗の下で走る運動会の選手'],
      'on my birthday': ['🎂', 'ろうそくの立った誕生日ケーキ'],
      'on birthdays': ['🎂', 'ろうそくの立った誕生日ケーキ'],
      'in summer': ['🌞🏖️', '太陽と夏のビーチ'],
      'on rainy days': ['🌧️☔', '雨雲と傘'],
      'at night': [eventClock('night', 90), '時計の針が月と星を描いた夜の時間帯を指している'],
      'before dinner': [eventClock('dinner', -16), '時計の針が夕食の時間帯の少し手前を指している'],
      'at breakfast': [eventClock('breakfast', 14), '時計の針がトーストを描いた朝食の時間帯の中を指している'],
      'before school': [eventClock('school', 45), '時計の針が学校の時間帯の少し手前を指している'],
      'at lunchtime': [eventClock('lunch', 180), 'お弁当と12時を指す時計'],
      'every morning': [
        `<svg class="morning-cycle" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="14" y="16" width="36" height="32" rx="5" fill="#93D0E0"/>
          <circle cx="32" cy="35" r="8" fill="#ffda43"/>
          <path d="M32 20v4m-12 1 3 3m21-3-3 3" fill="none" stroke="#ffea81" stroke-width="2" stroke-linecap="round"/>
          <path d="M14 34l6-6 13 13 12-14 5 5v11q0 5-5 5H19q-5 0-5-5Z" fill="#38774e"/>
          <path d="m14 40 8-6 10 8 14-10 4 4v7q0 5-5 5H19q-5 0-5-5Z" fill="#214b3b"/>
          <path d="M50 14a25 25 0 1 0 7 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
          <path d="m54 20-14-6 10-7z" fill="currentColor"/>
        </svg>`,
        '明るい青空の下、山の谷間から昇る朝日をぐるりと囲む矢印',
      ],
      'on weekends': [`<span class="weekend-symbols">🪐${sundaySun}</span>`, '土曜と日曜を表す土星と明るい黄色の太陽'],
      'after school': [eventClock('school', -65), '時計の針が学校の時間帯を過ぎている'],
      'after dinner': [eventClock('dinner', 77), '時計の針が夕食の時間帯を過ぎている'],
      'when I finish a project': [eventClock('craft', -65), '時計の針が工作ばさみのある時間帯を過ぎている'],
      'at the end of class': [eventClock('school', -90), '時計の針が校舎を描いた緑色の時間帯の終わりを指している'],
      'in class': [eventClock('school', 110), '時計の針が校舎を描いた緑色の時間帯の中を指している'],
    };
    if (Object.hasOwn(routineCues, time)) {
      const [symbol, label] = routineCues[time];
      return `<span class="day-calendar routine-calendar" role="img" aria-label="${label}"><b class="routine-cue" aria-hidden="true">${symbol}</b></span>`;
    }
    if (time === 'once a week') {
      return `<span class="day-calendar" role="img" aria-label="各週の同じ曜日に一つずつ印が付いたカレンダー"><span class="weekly-dots" aria-hidden="true">${'<i></i>'.repeat(21)}</span></span>`;
    }
    if (['every day', 'tomorrow', 'yesterday'].includes(time)) {
      const daily = time === 'every day';
      const laps = daily ? [12, 25, 38, 51] : [32];
      const direction = time === 'tomorrow' ? 'translate(80 0) scale(-1 1)' : '';
      const label = daily ? '地球の周りに、1周を表す矢印が4つ並んでいる'
        : time === 'tomorrow' ? '明日：右向きの矢印で地球を1周' : '昨日：左向きの矢印で地球を1周';
      return `<span class="day-calendar" role="img" aria-label="${label}">
        <svg class="daily-orbits" viewBox="0 0 80 64" aria-hidden="true">
          <g fill="none" stroke="#bf7900" stroke-width="2.4">
            ${laps.map(y => `<path d="M3 ${y}a37 4.5 0 0 1 74 0"/>`).join('')}
          </g>
          <image href="assets/calendar/earth.png" x="10" y="2" width="60" height="60"/>
          ${laps.map(y => `<g transform="translate(0 ${y}) ${direction}">
            <path d="M3 0q0 3.6 27 4.3M77 0q0 3.9-34 4.5" fill="none" stroke="#ffca22" stroke-width="2.8" stroke-linecap="round"/>
            <path d="${daily ? 'm45 .2-7 4.3 7 4Z' : 'M46-3 34 4.5 46 12Z'}" fill="#ffca22"/>
          </g>`).join('')}
        </svg></span>`;
    }
    if (time !== 'today') return '';
    return `
      <span class="day-calendar today" role="img" aria-label="地球儀の真ん中を矢印で指す、今日のカレンダー">
        <span class="day-pointer" aria-hidden="true"></span>
        <img src="assets/calendar/earth.png" alt="">
      </span>`;
  }
  function pictureDetail(detail, side) {
    if (!detail) return '';
    let visual;
    if (detail.file) {
      visual = `<img src="${esc(detail.file)}" alt="">`;
    } else if (detail.kind === 'spell') {
      visual = [...detail.text].map(letter => `<i>${esc(letter)}</i>`).join('');
    } else {
      visual = `<b>${esc(detail.text)}</b>`;
    }
    return `<span class="picture-detail" data-side="${esc(side)}" data-kind="${esc(detail.kind || 'art')}" role="img" aria-label="${esc(detail.alt)}">
      <small>${esc(detail.label)}</small><span class="detail-visual">${visual}</span></span>`;
  }
  function perfectTrail([first, face, top, bottom]) {
    const colors = ['#b75b31', '#c97750', '#d89372', '#e8b19b'];
    const marks = colors.map((color, i) => {
      const x = first + (face - first) * i / (colors.length - 1);
      const inset = (bottom - top) * .08 * i;
      return `<rect x="${x - .35}" y="${top + inset}" width=".7" height="${bottom - top - 2 * inset}" fill="${color}"/>`;
    });
    return `<svg class="scene-perfect-trail" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="過去の出来事から今の話し手に届く4本の線">${marks.join('')}</svg>`;
  }
  function sceneArtwork(img, q) {
    const wordOrigin = q.wordCardOrigin ?? q.wordBookOrigin;
    if (!q.imageQuestionMark && !q.imageSpeakerPose && !q.pictureDetail && !q.pictureFrequency && !q.handwriting && !wordOrigin && !q.letterCards && !q.subjectPointer && !q.perfectTrail) return img;
    const [x, y] = q.imageQuestionMark ?? [];
    return `<div class="marked-illustration">
      ${img}
      ${q.perfectTrail ? perfectTrail(q.perfectTrail) : ''}
      ${q.subjectPointer ? `<svg class="scene-handwriting" viewBox="0 0 400 300" aria-hidden="true"><path transform="translate(${q.subjectPointer.join(' ')})" d="M-3-18h6v9h5L0 0l-8-9h5Z" fill="#175d83" stroke="white" stroke-width="1.6" stroke-linejoin="round"/></svg>` : ''}
      ${q.letterCards ? `<svg class="scene-handwriting" viewBox="0 0 400 300" role="img" aria-label="机の上の文字カード：${esc(q.letterCards.text)}">
        <g transform="translate(${q.letterCards.origin.join(' ')}) rotate(${q.letterCards.angle ?? 5}) skewX(-15)" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="10" fill="#362f26">
          ${[...q.letterCards.text].map((letter, i) => `<text x="${i * (q.letterCards.spacing ?? 20.5)}" y="3">${esc(letter)}</text>`).join('')}
        </g></svg>` : ''}
      ${wordOrigin ? `<svg class="scene-handwriting" viewBox="0 0 400 300" role="img" aria-label="りんご、犬、カップの絵に apple、dog、cup と書いてある">
        <g transform="translate(${wordOrigin.join(' ')})" font-family="Arial, sans-serif" font-weight="bold" font-size="9.5" fill="#352b29" text-anchor="middle">
          ${(q.wordBookOrigin ? [['apple', 0, 0], ['dog', 32, -3], ['cup', 22, 14]] : [['apple', 0, 0], ['dog', 10, 18], ['cup', 21, 39]]).map(([word, x, y]) => `<g transform="translate(${x} ${y}) rotate(-5)"><rect x="-14" y="-1" width="28" height="9.8" rx="1" fill="#fff9ef"/><text y="6.6">${word}</text></g>`).join('')}
        </g></svg>` : ''}
      ${q.handwriting ? `<svg class="scene-handwriting" viewBox="0 0 400 300" role="img" aria-label="${esc(q.handwriting.text)}"><g transform="translate(${q.handwriting.position.join(' ')}) rotate(${q.handwriting.angle})">${q.handwriting.paperWidth ? `<rect x="-${q.handwriting.paperWidth}" y="-${q.handwriting.size}" width="${q.handwriting.paperWidth + 1}" height="${q.handwriting.size + 2}" rx="1" fill="#fff9ef"/>` : ''}<text text-anchor="end" font-family="Segoe Print, cursive" font-size="${q.handwriting.size}" font-weight="600" fill="#473a35">${esc(q.handwriting.text)}</text></g></svg>` : ''}
      ${q.imageQuestionMark ? `<span class="scene-question-mark" style="--question-x:${esc(x)}%;--question-y:${esc(y)}%" aria-hidden="true">?</span>` : ''}
      ${q.imageSpeakerPose ? `<span class="scene-speaker" data-pose="${esc(q.imageSpeakerPose)}" data-placement="${esc(q.imageSpeakerPlacement ?? '')}" aria-hidden="true"></span>` : ''}
      ${q.pictureFrequency ? `<span class="picture-frequency" style="--frequency-columns:${q.pictureFrequency.length / 2}" role="img" aria-label="${q.pictureFrequency.length}回中${[...q.pictureFrequency].filter(x => x === '1').length}回">${[...q.pictureFrequency].map(x=>`<i>${x === '1' ? '✓' : ''}</i>`).join('')}</span>` : ''}
      ${pictureDetail(q.pictureDetail, q.detailSide)}
    </div>`;
  }
  function renderPicture(q) {
    if (!q.image) {
      $('pictureScene').innerHTML = `<div class="scene-pending japanese">${esc(q.ja)}</div>`;
      return;
    }
    $('pictureScene').innerHTML = illustratedScene(q);
  }
  function sceneTime(q) {
    return q.question?.token === 'when' ? 'when' : q.slots?.time.en ?? q.blocks.find(([role]) => role === '時')?.[1];
  }
  function illustratedScene(q) {
    const time = sceneTime(q);
    const img = `<img class="scene-illustration" src="${esc(q.image)}" alt="${esc(q.imageAlt)}" width="860" height="644">`;
    return `
      <div class="scene-visual">
        ${sceneArtwork(img, q)}
        ${calendarFor(time)}
      </div>`;
  }
  function visualKey(q) {
    if (!visualKeys.has(q.id)) {
      const art = sceneArtwork(q.image.split('?')[0], q);
      visualKeys.set(q.id, art.replace(/aria-label="[^"]*"/g, '') + calendarFor(sceneTime(q)));
    }
    return visualKeys.get(q.id);
  }
  function renderActivity(q) {
    const listen = state.mode === 'listen';
    if (listen && !listeningSets.has(q.id)) listeningSets.set(q.id, Construction.listeningChoices(q, DATA.examples, visualKey));
    const options = listen ? listeningSets.get(q.id) : Construction.replyChoices(q);
    const pick = activityPicks.get(activityKey());
    $('choiceActivity').innerHTML =
      `<div class="listen-controls"><button data-hear="normal" ${hasSpeech ? '' : 'disabled'}>🔊 聞く</button>
      <button data-hear="slow" ${hasSpeech ? '' : 'disabled'}>🐢 ゆっくり聞く</button></div>` +
      (hasSpeech ? '' : '<p>このブラウザーは音声の読み上げに対応していません。</p>') +
      '<div class="listen-grid">' + options.map((item, i) => {
        const value = listen ? item.id : item;
        const content = listen ? illustratedScene(item) + (answerResult ? `<span lang="en">${esc(item.en)}</span>` : '') : esc(item);
        return `<button class="activity-option" data-option="${esc(value)}" aria-pressed="${value === pick}"${listen ? (!answerResult ? ` aria-label="絵 ${i + 1}"` : '') : ' lang="en"'}>${content}</button>`;
      }).join('') + '</div>';
  }
  function renderExercise(updateResult = true) {
    cancelDrag();
    const q = getQ(), active = cardExercise();
    const pictureMode = usingLists();
    $('sceneNavigation').classList.toggle('picture-mode', pictureMode);
    $('japanese').textContent = q.ja;
    $('japanese').parentElement.hidden = pictureMode;
    $('modeSwitcher').hidden = false;
    $('selectMode').setAttribute('aria-pressed', pictureMode);
    $('reviewMode').hidden = !review;
    $('pictureScene').hidden = !pictureMode && !(q.image && q.group === 'tense-pictures');
    const activity = fourMode();
    $('cardsMode').setAttribute('aria-pressed', !review && state.mode === 'cards');
    $('listenMode').setAttribute('aria-pressed', activity && state.mode === 'listen');
    $('replyMode').setAttribute('aria-pressed', activity && state.mode === 'reply');
    $('pool').hidden = activity || pictureMode;
    $('slots').parentElement.hidden = activity;
    $('choiceActivity').hidden = !activity;
    if (activity) {
      $('japanese').parentElement.hidden = true;
      $('pictureScene').hidden = true;
      renderActivity(q);
      renderResult(q);
      return;
    }
    const targets = Construction.targetsFor(active).map((id, index) => ({
      id, index, role: Construction.targetRole(active, id),
      en: active.practiceFormat === 'slots' ? active.slots[id].en : active.blocks[id]?.[1],
    }));
    const parts = practiceParts(targets, q, !review);
    const enabled = new Set(review ? targets.map(target => target.id) : enabledTargets());
    if (pictureMode) {
      renderPictureChoices(q, parts, enabled);
    } else {
      const cards = Construction.cardsFor(active), placements = attempt();
      renderCardPool(active, cards, placements);
      renderCardSlots(active, cards, placements, parts, enabled);
    }
    if (!$('pictureScene').hidden) renderPicture(q);
    if (updateResult) renderResult(q);
    else renderSlotFeedback(q);
  }
  function renderCardPool(q, cards, placements) {
    const remaining = Construction.cardPoolIndices(q, cards).filter(i => !placements[i]);
    const emptyPool = review ? 'すべてのカードを置きました。' : '使わない欄は空欄のまま。';
    $('pool').innerHTML = `<div class="pool-cards">${remaining.map(i => poolCardHTML(cards[i], i)).join('') || `<span class="muted">${emptyPool}</span>`}</div>`;
  }
  const seatSlot = `<div class="slot seat" title="${seatTitle}">空席</div>`;
  function renderPictureChoices(q, targets, enabled) {
    const values = picks();
    $('slots').innerHTML = renderPartGroups(targets, ({ id, role, label, seat }) => {
      if (seat) return seatSlot;
      const prompt = role === 'question-marker' || role.startsWith('疑問主部＝') ? '疑問主部１' : label;
      return `
      <select class="slot list-choice${values[id] ? '' : ' placeholder'}" id="choice-${esc(id)}"
        data-choice="${esc(id)}" data-role="${esc(role)}" data-label="${esc(prompt)}" aria-label="${esc(prompt)}を選ぶ" ${enabled.has(id) ? '' : 'disabled'}>
        <option value="__unanswered__" ${Object.hasOwn(values, id) ? '' : 'selected'}>${esc(choicePrompt(prompt))}</option>
        ${Construction.choicesFor(DATA, q, id).map(text => `<option value="${esc(text)}" ${values[id] === text ? 'selected' : ''}>${esc(Construction.choiceLabel(q, id, text))}</option>`).join('')}
      </select>`;
    });
  }
  function renderCardSlots(active, cards, placements, targets, enabled) {
    $('slots').innerHTML = renderPartGroups(targets, ({ id: target, role, label, index, seat }) => {
      if (seat) return seatSlot;
      const i = placements.indexOf(target);
      const slotName = review ? String(index + 1) : active.practiceFormat === 'modifiers' && role !== 'support' ? `${index + 1}. ${label}` : label;
      const card = cards[i];
      const contents = card?.text;
      const accessibleLabel = contents ? `${slotName}：${contents}` : `${slotName}に置く`;
      const cardState = contents ? ` data-card="${i}" aria-pressed="${selected === i}"` : '';
      return `<button type="button" class="slot card-slot${contents ? ' card' : ''}${selected === i ? ' selected' : ''}"
        data-drop="${esc(target)}" data-target="${esc(target)}" data-role="${esc(role)}"${cardState}
        ${enabled.has(target) ? '' : 'disabled'} ${review && contents ? 'lang="en"' : ''} aria-label="${esc(accessibleLabel)}">${esc(contents || slotName)}</button>`;
    });
  }
  function renderSlotFeedback(q) {
    let wrong = [];
    if (answerResult === false) {
      if (usingLists()) {
        const choices = picks();
        wrong = Construction.targetsFor(q).filter(target => !Construction.choiceMatches(q, choices, target));
      } else {
        wrong = Construction.wrongCardTargets(cardExercise(), attempt());
      }
    }
    for (const slot of $('slots').querySelectorAll('.slot')) {
      const invalid = wrong.includes(slot.dataset.choice ?? slot.dataset.target);
      slot.classList.toggle('wrong', invalid);
      if (invalid) slot.setAttribute('aria-invalid', 'true');
      else slot.removeAttribute('aria-invalid');
    }
  }
  function renderResult(q) {
    if (!fourMode()) renderSlotFeedback(q);
    $('feedback').innerHTML = answerResult === false ?  `<div class="feedback">${fourMode() ? 'もう一度えらんでみよう。' : 'もう少し。点線の欄を見直してみよう。'}</div>` : '';
    if (!answerResult) {
      $('result').replaceChildren();
      return;
    }
    const parts = labelParts(Construction.cardsFor(q).map((card, index) => ({ ...card, index })), q);
    const foundation = examplesById.get(q.foundationId);
    const next = nextAfterAnswer();
    $('result').innerHTML = `
      <div class="result${state.hideJapanese ? ' hide-japanese' : ''}">
        <p class="full-english" lang="en">${esc(q.en)}</p>
        ${state.mode === 'reply' && q.reply ? `<p class="muted"><span class="result-explanation">こたえ </span><span lang="en">${esc(q.reply)}</span></p>` : ''}
        ${q.base && q.practiceFormat !== 'ordered' ? `<p class="muted"><span class="result-explanation">もとの文 </span><span lang="en">${esc(q.base)}</span></p>` : ''}
        ${q.note ? `<p class="result-explanation">${esc(q.note)}</p>` : ''}
        ${foundation ? `<details class="foundation-example">
          <summary>同じ形のレベル1例文</summary>
          <p lang="en">${esc(foundation.en)}</p><p class="result-explanation">${esc(foundation.ja)}</p>
        </details>` : ''}
        <div class="actions speech-controls" role="group" aria-label="英文の読み上げ">
          <select id="voice" aria-label="読み上げる声"></select>
          <div class="speech-buttons">
            <button id="speakNormal" data-speed="normal" ${hasSpeech ? '' : 'disabled'}>普通に読む</button>
            <button id="speakSlow" data-speed="slow" ${hasSpeech ? '' : 'disabled'}>ゆっくり読む</button>
            <span class="speech-status" id="speechStatus" role="status">${hasSpeech ? esc(speechStatus) : '音声非対応'}</span>
          </div>
        </div>
        <div class="spoken" role="group" aria-label="英文の対訳カード">${parts.map(({ role, en, text, index, label }) => {
          const content = `
            <span class="answer-label">${esc(label)}</span>
            <span class="answer-ja">${esc(text)}</span>`;
          return en
            ? `<button type="button" class="answer-part" data-role="${esc(role)}" data-speak-part="${index}" ${hasSpeech ? '' : 'disabled'}>${content}<span lang="en">${esc(en)}</span></button>`
            : `<div class="answer-part japanese-only" data-role="${esc(role)}">${content}</div>`;
        }).join('')}</div>
        <div class="result-actions">
          ${hasSpeech ? `<label class="check-option"><input id="resultAutoSpeak" type="checkbox" ${state.autoSpeak ? 'checked' : ''}> 正解時に自動で読む</label>` : ''}
          <label class="check-option"><input id="hideJapanese" type="checkbox" ${state.hideJapanese ? 'checked' : ''}> 対訳をかくす</label>
          ${review ? '' : '<button type="button" id="startReview">英語カードで復習</button>'}
          <button type="button" id="resultNext" class="result-next"${next.id ? ` data-next-lesson="${esc(next.id)}"` : ' disabled'}>${esc(next.label)}</button>
        </div>
      </div>`;
    populateVoices();
  }
  function render() {
    const position = navigation();
    synchronizeFilters();
    renderCourse(position);
    renderNav(position);
    const available = position.lessons.length > 0;
    $('emptyPractice').hidden = available;
    $('emptyPractice').textContent = state.levels.length && course.mini
      ? 'この組み合わせの問題はありません。左上のメニューから、場面かレベルをえらんでね。'
      : '左上のメニューから、練習する例文をえらんでね。';
    $('exercise').hidden = !available;
    $('positionRow').hidden = !available;
    $('reset').hidden = !available;
    $('openGuide').hidden = !available;
    if (available) {
      renderExercise();
      maybeOpenLevelGuide();
    }
    else $('modeSwitcher').hidden = state.mode !== 'reply';
  }
  function applyFilters(preferredId) {
    course = Construction.practiceCourse(DATA, state);
    const { eligible } = course;
    if (preferredId && eligible.some(q => q.id === preferredId)) {
      choose(preferredId);
      return;
    }
    if (eligible.length && !eligible.includes(getQ())) {
      choose((firstUnfinished(eligible) || eligible[0]).id);
      return;
    }
    if (!eligible.length) stopSpeech();
    save();
    render();
  }
  function changeFilters() {
    const checked = [...$('levelChoices').querySelectorAll('input:checked')].map(input => input.value);
    state.standardLevel2 = checked.includes('2');
    state.extraLevel2 = checked.includes('2-extra');
    state.levels = [...new Set(checked.map(value => value === '2-extra' ? 2 : Number(value)))];
    state.group = 'all';
    applyFilters();
  }
  const levelOptions = DATA.levels.flatMap(level => {
    const base = { key: String(level.id), label: level.label, summary: levelGuides[level.id].summary };
    return level.id === 2
      ? [base, { key: '2-extra', label: `${level.label}（たっぷり）`, summary: '主語や場面を変えた問題もすべて含めて練習します。' }]
      : [base];
  });
  $('levelChoices').innerHTML = levelOptions.map(level => `
    <label>
      <input type="checkbox" value="${esc(level.key)}" aria-labelledby="levelName-${esc(level.key)}" aria-describedby="levelSummary-${esc(level.key)}">
      <span>
        <strong class="level-choice-name" id="levelName-${esc(level.key)}">${esc(level.label)}</strong>
        <span class="level-choice-summary" id="levelSummary-${esc(level.key)}">${esc(level.summary)}</span>
      </span>
    </label>`).join('');
  $('levels').addEventListener('change', event => {
    if (event.target === $('allLevels')) {
      for (const checkbox of $('levelChoices').querySelectorAll('input')) {
        checkbox.checked = event.target.checked;
      }
    }
    changeFilters();
  });
  $('mistakesOnly').addEventListener('change', event => {
    state.mistakesOnly = event.target.checked;
    applyFilters();
  });
  $('miniView').addEventListener('change', event => {
    state.courseView = event.target.checked ? 'mini' : 'all';
    applyFilters();
  });
  $('courseTheme').addEventListener('change', event => {
    state.sceneTheme = event.target.value;
    applyFilters();
  });
  $('courseSet').addEventListener('change', event => {
    const set = course.sets[Number(event.target.value)];
    if (set) choose((firstUnfinished(set) || set[0]).id);
  });
  const lessonDrawer = $('lessonDrawer');
  new ResizeObserver(updateLessonScrollbar).observe($('lessons'));
  const levelGuide = $('levelGuide');
  let guideLevel = null, guideForFirstVisit = false;
  function maybeOpenLevelGuide() {
    if (lessonDrawer.open || $('exercise').hidden) return;
    const level = getQ().level;
    if (levelGuide.open && guideLevel !== level) levelGuide.close();
    if (!levelGuide.open && !state.seenGuides.includes(level)) openLevelGuide(true);
  }
  function openLevelGuide(firstVisit) {
    const level = DATA.levels.find(level => level.id === getQ().level);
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
      const q = example.id ? DATA.examples.find(q => q.id === example.id) : example;
      const source = q.parts ?? Construction.cardsFor(q);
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
            <span class="answer-ja">${esc(text)}</span>
            ${en ? `<span lang="en">${esc(en)}</span>` : ''}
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
  let menuOpenedByPointer = false;
  $('openMenu').addEventListener('click', event => {
    if (state.mistakesOnly) applyFilters();
    menuOpenedByPointer = Boolean(event.pointerType) || event.detail > 0;
    if (menuOpenedByPointer) event.currentTarget.blur();
    lessonDrawer.showModal();
    $('openMenu').setAttribute('aria-expanded', 'true');
    $('lessons').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  });
  $('closeMenu').addEventListener('click', () => lessonDrawer.close());
  lessonDrawer.addEventListener('close', () => {
    if (lessonDrawer.open) return;
    const trigger = $('openMenu');
    trigger.setAttribute('aria-expanded', 'false');
    if (menuOpenedByPointer && document.activeElement === trigger) trigger.blur();
    maybeOpenLevelGuide();
  });
  lessonDrawer.addEventListener('click', event => {
    if (event.target !== lessonDrawer) return;
    const bounds = lessonDrawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) lessonDrawer.close();
  });
  compactChoices.addEventListener('change', () => {
    for (const select of $('slots').querySelectorAll('[data-choice]')) {
      select.options[0].textContent = choicePrompt(select.dataset.label);
    }
  });
  $('slots').addEventListener('change', event => {
    const choice = event.target;
    const role = choice.dataset.choice;
    const q = getQ();
    if (!usingLists() || !Construction.targetsFor(q).includes(role) || !targetAllowed(role)) return;
    stopSpeech();
    const values = picks();
    if (choice.value === '__unanswered__') delete values[role];
    else values[role] = choice.value;

    // Keep the native selects in place so Safari can finish dismissing its picker.
    const enabled = enabledTargets();
    for (const select of $('slots').querySelectorAll('[data-choice]')) {
      select.disabled = !enabled.includes(select.dataset.choice);
      select.classList.toggle('placeholder', !values[select.dataset.choice]);
    }
    if (answerResult !== null) {
      answerResult = null;
      renderResult(q);
    }
  });
  function moveCard(index, target, focusSelector = `[data-card="${index}"]`) {
    if (!targetAllowed(target)) return;
    stopSpeech();
    const q = cardExercise();
    attempts.set(q.id, Construction.place(q, attempt(), index, target));
    selected = null;
    answerResult = null;
    renderExercise();
    document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
  function dropZone(x, y) {
    const zone = document.elementFromPoint(x, y)?.closest('[data-drop]');
    return zone && targetAllowed(zone.dataset.drop) ? zone : null;
  }
  function updateDrag() {
    if (!drag?.moved) return;
    drag.ghost.style.left = `${drag.x}px`; drag.ghost.style.top = `${drag.y}px`;
    const zone = dropZone(drag.x, drag.y);
    if (drag.zone !== zone) {
      drag.zone?.classList.remove('drop-hover'); zone?.classList.add('drop-hover'); drag.zone = zone;
    }
  }
  function scrollWhileDragging() {
    if (!drag?.moved) return;
    // Keep lower rows reachable when dragging with a finger on a small screen.
    const edge = 64, height = window.innerHeight;
    if (drag.y < edge) window.scrollBy(0, -Math.ceil((edge - drag.y) / 5));
    else if (drag.y > height - edge) window.scrollBy(0, Math.ceil((drag.y - height + edge) / 5));
    updateDrag();
    drag.frame = requestAnimationFrame(scrollWhileDragging);
  }
  function cancelDrag() {
    if (!drag) return;
    const previous = drag; drag = null;
    if (previous.moved) suppressClickUntil = Date.now() + 450;
    cancelAnimationFrame(previous.frame);
    previous.ghost?.remove(); previous.source.classList.remove('drag-source'); previous.zone?.classList.remove('drop-hover');
    if (previous.source.hasPointerCapture(previous.pointerId)) previous.source.releasePointerCapture(previous.pointerId);
  }
  document.addEventListener('dragstart', event => { if (event.target.closest('[data-card]')) event.preventDefault(); });
  document.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const source = event.target.closest('[data-card]'); if (!source || source.disabled) return;
    drag = { source, index: Number(source.dataset.card), pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false };
    source.setPointerCapture(event.pointerId);
  });
  document.addEventListener('pointermove', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    drag.x = event.clientX; drag.y = event.clientY;
    if (!drag.moved && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) >= 7) {
      drag.moved = true; stopSpeech();
      drag.ghost = drag.source.cloneNode(true);
      drag.ghost.removeAttribute('data-card'); drag.ghost.removeAttribute('aria-pressed');
      drag.ghost.setAttribute('aria-hidden', 'true'); drag.ghost.tabIndex = -1;
      drag.ghost.className = 'card drag-ghost';
      drag.ghost.style.width = `${drag.source.getBoundingClientRect().width}px`;
      document.body.append(drag.ghost); drag.source.classList.add('drag-source');
      drag.frame = requestAnimationFrame(scrollWhileDragging);
    }
    if (drag.moved) { event.preventDefault(); updateDrag(); }
  }, { passive: false });
  document.addEventListener('pointerup', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const { index, moved } = drag;
    const zone = moved ? dropZone(event.clientX, event.clientY) : null;
    cancelDrag();
    if (moved) { event.preventDefault(); if (zone) moveCard(index, zone.dataset.drop); }
  });
  document.addEventListener('pointercancel', event => { if (drag?.pointerId === event.pointerId) cancelDrag(); });
  document.addEventListener('lostpointercapture', event => { if (drag?.pointerId === event.pointerId) cancelDrag(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelDrag();
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (drag || document.querySelector('dialog[open]') || event.target.isContentEditable ||
        event.target.closest?.('select, input, textarea, [role="tablist"]')) return;
    event.preventDefault();
    if (!event.repeat) $(event.key === 'ArrowRight' ? 'next' : 'previous').click();
  });
  window.addEventListener('blur', cancelDrag);
  document.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.hasAttribute('data-card') && event.detail !== 0 && Date.now() < suppressClickUntil) {
      event.preventDefault(); return;
    }
    if (button.dataset.hear) { speak(getQ().en, button.dataset.hear); return; }
    if (button.hasAttribute('data-option')) {
      if (answerResult) {
        if (hasSpeech) speak(state.mode === 'listen' ? examplesById.get(button.dataset.option).en : button.dataset.option, 'normal');
      } else {
        activityPicks.set(activityKey(), button.dataset.option);
        answerResult = null;
        for (const option of $('choiceActivity').querySelectorAll('[data-option]')) option.setAttribute('aria-pressed', option === button);
        renderResult(getQ());
      }
      return;
    }
    if (button.hasAttribute('data-speak-part')) { speak(Construction.cardsFor(getQ())[Number(button.dataset.speakPart)]?.en); return; }
    if (button.dataset.lesson) { lessonDrawer.close(); choose(button.dataset.lesson); return; }
    const i = Number(button.dataset.card);
    if (button.hasAttribute('data-target') && selected !== null && i !== selected) {
      moveCard(selected, button.dataset.target, `[data-target="${button.dataset.target}"]`);
      return;
    }
    if (button.hasAttribute('data-card')) {
      if (selected === i) { moveCard(i, ''); return; }
      selected = i;
      renderExercise(false);
      document.querySelector(`[data-card="${i}"]`)?.focus({ preventScroll: true }); return;
    }
    switch (button.id) {
      case 'cardsMode': case 'selectMode': case 'listenMode': case 'replyMode': {
        const destination = Construction.modeDestination(DATA.examples, getQ(), button.id.replace('Mode', ''));
        stopSpeech();
        review = null; selected = null; answerResult = null;
        // applyFilters selects the requested question and clears its transient UI.
        const { current, ...filters } = destination;
        Object.assign(state, filters);
        applyFilters(current);
        break;
      }
      case 'startReview':
        stopSpeech(); review = Construction.englishReview(getQ());
        attempts.delete(review.id);
        selected = null; answerResult = null; renderExercise();
        $('pool').querySelector('[data-card]')?.focus({ preventScroll: true });
        $('practicePane').scrollTop = 0;
        break;
      case 'check': checkAnswer(getQ()); break;
      case 'reset':
        stopSpeech();
        if (fourMode()) activityPicks.delete(activityKey());
        else if (usingLists()) selections.delete(state.current);
        else attempts.delete(cardExercise().id);
        selected = null; answerResult = null; renderExercise(); break;
      case 'previous': case 'next': {
        const { lessons, index } = navigation();
        const next = lessons[index + (button.id === 'next' ? 1 : -1)];
        if (index >= 0 && next) choose(next.id);
        break;
      }
      case 'resultNext':
        if (state.mistakesOnly) applyFilters(button.dataset.nextLesson);
        else choose(button.dataset.nextLesson);
        if (!usingLists() && !levelGuide.open) $('slots').querySelector('.slot:enabled')?.focus({ preventScroll: true });
        break;
      case 'speakNormal': case 'speakSlow': {
        speechSpeed = button.dataset.speed;
        speak(getQ().en);
        try { localStorage.setItem(SPEED_KEY, speechSpeed); } catch { storageOK = false; save(); }
        break;
      }
    }
  });
  function englishVoices() {
    return Construction.readingVoices(hasSpeech ? speechSynthesis.getVoices() : [], savedVoice);
  }
  function voiceName(name) {
    return name.split(/\s+[-–—]\s+/)[0]
      .replace(/^(?:Microsoft|Apple|Google)\s+/i, '')
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s+(?:Online|Desktop|Natural|Neural|Enhanced|Premium)\b/gi, '')
      .replace(/^(?:US\s+)?English(?:\s+(?:US|United States))?$/i, '')
      .trim() || '標準';
  }
  function populateVoices() {
    const picker = $('voice');
    if (!picker) return;
    const { voices, preferred, onlyNovelty } = englishVoices();
    const options = new Map();
    for (const voice of voices) {
      const label = voiceName(voice.name);
      if (!options.has(label) || voice === preferred) options.set(label, voice.voiceURI);
    }
    picker.replaceChildren(...(options.size ? [...options].map(([label, uri]) => new Option(label, uri)) : [new Option(onlyNovelty ? '通常の米国英語音声なし' : '自動', '')]));
    picker.disabled = !preferred;
    if (preferred) picker.value = preferred.voiceURI;
  }
  $('result').addEventListener('change', event => {
    if (event.target.id === 'resultAutoSpeak') {
      setAutoSpeak(event.target.checked);
      return;
    }
    if (event.target.id === 'hideJapanese') {
      state.hideJapanese = event.target.checked;
      event.target.closest('.result').classList.toggle('hide-japanese', state.hideJapanese);
      save();
      return;
    }
    if (event.target.id !== 'voice') return;
    stopSpeech();
    savedVoice = event.target.value;
    try { localStorage.setItem(VOICE_KEY, JSON.stringify({ voiceURI: savedVoice })); } catch { storageOK = false; save(); }
  });
  function speak(text, exerciseRate) {
    if ((!answerResult && !fourMode()) || !hasSpeech || !text) return;
    stopSpeech();
    const run = speechRun;
    const { preferred: voice, onlyNovelty } = englishVoices();
    if (onlyNovelty) {
      setSpeechStatus('端末で米国英語の通常の読み上げ音声を追加してください。');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text); // Never derive speech from the internal question marker.
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US'; utterance.rate = speechRates[exerciseRate || speechSpeed];
    const report = text => { if (run === speechRun) setSpeechStatus(text); };
    const parts = text === getQ().en && answerResult ? [...document.querySelectorAll('.answer-part[data-speak-part]')] : [];
    let offset = 0;
    const starts = parts.map(part => {
      const start = offset;
      offset += part.querySelector('[lang="en"]').textContent.length + 1;
      return start;
    });
    let highlighted = -1;
    const mark = i => {
      if (run !== speechRun || i <= highlighted || !parts[i]) return;
      parts[highlighted]?.classList.remove('speaking');
      parts[i].classList.add('speaking');
      highlighted = i;
    };
    let measured = false;
    utterance.onstart = () => {
      if (run !== speechRun) return;
      report('読み上げ中…');
      mark(0);
      if (!measured && !highlightTimers.length) {
        // Allow time for the voice to deliver its first word boundaries.
        highlightTimers = starts.slice(1).map((start, i) => setTimeout(() => {
          if (!measured) mark(i + 1);
        }, 300 + start * 66 / utterance.rate));
      }
    };
    utterance.onboundary = event => {
      if (run !== speechRun || event.name !== 'word' || !Number.isInteger(event.charIndex) ||
          event.charIndex < 0 || event.charIndex >= text.length) return;
      if (!measured && event.charIndex > 0) {
        measured = true;
        cancelHighlightTimers();
      }
      mark(starts.findLastIndex(start => start <= event.charIndex));
    };
    const finish = message => {
      if (run !== speechRun) return;
      clearHighlight();
      report(message);
      speechRun++;
    };
    utterance.onend = () => finish('');
    utterance.onerror = event => finish(['canceled', 'interrupted'].includes(event.error) ? '' : '音声エラー');
    try { speechSynthesis.speak(utterance); } catch { finish('音声エラー'); }
  }
  if (hasSpeech) speechSynthesis.addEventListener('voiceschanged', populateVoices);
  if (location.hash === '#tense-pictures') openTensePictures();
  else applyFilters();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#tense-pictures') openTensePictures();
  });
})();
