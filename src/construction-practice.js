/* Shared exercise rules are also used by the Node tests. */
'use strict';
const Construction = (() => {
  const roles = ['S', 'support', 'predicate', 'P1', 'P2', 'place', 'time'];
  const basicSupportChoices = ['する', 'した', 'である', 'であった'];
  const advancedOptionalRoles = ['P1', 'P2', '場所', '時'];
  const predicateSupportRoles = ['support', '助動詞', '助動詞＋否定', '否定', 'be', '疑問の支え'];
  const predicateRoles = new Set([...predicateSupportRoles, 'predicate', '述語', '述語の残り']);
  function isSupportRole(role) { return role === '頻度' || predicateSupportRoles.includes(role); }
  // A question moves the first support in front of the subject. Its seat stays right
  // after the subject, and いつも or a second support stay with that seat.
  function seatAfter(roles) {
    const subject = roles.indexOf('S');
    return subject > 0 && roles.slice(0, subject).some(role => role !== '頻度' && isSupportRole(role)) ? subject : -1;
  }
  function cardsFor(q) {
    return q.level === 1
      ? roles.filter(r => q.slots[r].ja).map(r => ({ text: q.slots[r].ja, role: r, en: q.slots[r].en }))
      : q.blocks.map(([role, en, text]) => ({ text, role, en }));
  }
  function targetsFor(q) {
    if (q.level === 1) return roles;
    const targets = q.blocks.map((_, i) => String(i));
    if (q.review) return targets;
    const core = targets.filter(id => !advancedOptionalRoles.includes(targetRole(q, id)));
    const optional = advancedOptionalRoles.map(role => targets.find(id => targetRole(q, id) === role) ?? role);
    return [...core, ...optional];
  }
  function targetRole(q, id) {
    return q.level === 1 || advancedOptionalRoles.includes(id) ? id : q.blocks[Number(id)][0];
  }
  function expectedTarget(q, i) { return q.level === 1 ? cardsFor(q)[i].role : String(i); }
  function wrongCardTargets(q, placements) {
    const expected = cardsFor(q).map((_, i) => expectedTarget(q, i));
    return targetsFor(q).filter(target => placements.indexOf(target) !== expected.indexOf(target));
  }
  function isCorrect(q, placements) {
    return wrongCardTargets(q, placements).length === 0;
  }
  function rotateChoices(options, seed) {
    const offset = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
    return options.slice(offset).concat(options.slice(0, offset));
  }
  const questionChoices = {
    whether: 'かどうか', what: 'なに（何）', who: 'だれ（誰）', where: 'どこ（何処）',
    when: 'いつ（何時）', why: 'なぜ（何故）', which: 'どれ・どの', how: 'どうやって'
  };
  const subjectChoices = ['私', 'あなた', '彼', '彼女', '私たち', 'あなたたち', '彼ら', 'それ'];
  const preferredChoiceOrder = new Map([
    ...basicSupportChoices, 'ことがある', ...Object.values(questionChoices),
    ...subjectChoices, '彼女たち',
  ].map((label, index) => [label, index]));
  const japaneseOrder = new Intl.Collator('ja');
  function distinctAlternatives(correct, values) {
    return [...new Set(values)].filter(text => text && text !== correct);
  }
  // Each line lists labels that can describe the same picture. A label can belong
  // to several lines: both a cartoon and a soccer match can be TV programs.
  const overlappingPictureLabels = {
    P1: [
      'カレー ごはん', 'ロープ 綱', 'バス 赤いバス', '猫 白い猫', 'ロボット 小さなロボット',
      '絵 花の絵', '絵 星の絵', '絵 魚の絵', '小さな馬 ポニー', 'かばん 自分のかばん 自分たちのかばん',
      '友だち 彼 おとなりさん 新しいクラスメート 男の人',
      '友だち 彼女 おとなりさん 新しいクラスメート 女の人',
      '彼 先生 お父さん 男の人', '彼女 先生 お母さん 女の人',
      '彼 おじいちゃん 男の人', '彼女 おばあちゃん 女の人',
      '彼のところ 友だちのところ', 'おばあちゃんのところ 友だちのところ',
      'ここ この部屋', 'ここ 公園', 'ここ 学校',
      'テレビ番組 アニメ', 'テレビ番組 サッカーの試合',
      '本 まんが 絵本 動物の本 短いお話 お気に入りの本',
      '歌 好きな歌 新しい歌 楽しい歌 誕生日の歌',
      '先生の質問 かんたんな質問 最後の質問',
      '宿題 英語の単語 名前 新しい単語 短い手紙', '英語 英語の単語 新しい単語',
      '宿題 本 ノート',
      'サッカー サッカーの試合 友だちとサッカー 新しいスポーツ',
      'ゲーム 新しいゲーム 友だちとカードゲーム', 'ダンス 新しいダンス',
      '紙 白い紙', 'カード 青いカード', '水 冷たい水', 'ジュース りんごジュース', 'ジュース ぶどうジュース',
      '風船 赤い風船', 'パン 小さなパン',
      'ボール 小さなボール 青いボール', 'ボール 小さなボール 赤いボール',
      'かさ 傘', 'ポニー 小さな馬', '紙飛行機 紙ひこうき', 'たこ 青いたこ', 'たこ 赤いたこ',
      '帽子 ぼうし 赤いぼうし 紙のぼうし', '鉛筆 新しい鉛筆 緑の鉛筆',
      '毛布 やわらかい毛布', '箱 小さな箱', '石 小さな石', '机 小さな机',
      'ノート 新しいノート お母さんとノート', 'パン お母さんと小さなパン',
      'シャツ 青いシャツ', 'コート 上着 黄色いコート', 'りんご 小さなりんご',
      '木の葉 赤い葉っぱ', 'スープ お父さんとスープ', 'カレー お父さんとカレー',
      'シール 友だちとシール', 'クッキー 友だちとクッキー', 'おもちゃの車 お父さんとおもちゃの車',
    ],
    P2: [
      '絵 地図 写真', 'カード 手紙 写真', 'カード シール',
      '質問 名前', '予定 時刻 答え',
    ],
    place: [
      '家で 部屋で ソファで ベッドで ふとんで', '家で 庭で',
      '家で 部屋で 居間で ソファで テーブルで 机で', '家で 台所で 流し台で テーブルで',
      '学校で 机で テーブルで',
      '窓のそばで 家で 部屋で 居間で 台所で 机で テーブルで 本棚のそばで',
      '本棚のそばで 家で 部屋で 居間で 机で テーブルで',
      'まな板の上で 台所で 家で テーブルで',
      '学校で 校庭で', '学校で 先生のとなりに',
      'ここ 外 バス停で 通りで', 'ここ 外 公園で 校庭で 庭で',
      '公園で ベンチで ベンチに 木の下で 木の下に 芝生に 外',
      '庭で 木の下で 木の下に 芝生に 外', '公園で 川のそば 外',
      '海で 浜辺で 外', '湖で 浜辺で 外', 'テントで 外',
    ],
    time: ['朝ごはんに 朝食のときに 朝に', '今 今日', '新学期に 登校初日に'],
    頻度: ['よく たいてい'],
    predicate: [
      'あげる あげます あげている くれる くれます くれている',
      '行く 行きます 向かっている 来る 来ます 来ている 来る途中 歩く 歩きます 歩いている 歩いて通る 歩いて通っている 遊びに行く 遊びに行きます 遊びに行っている',
      '遊ぶ 遊んでいる 遊びに行く 遊びに行っている',
      '持つ 持ちます 持っている 運ぶ 運びます 運んでいる 持ってくる 持ってきます 持ってきている 持っていく 持ち上げる 持ち上げます 持ち上げている',
      '持つ 持ちます 持っている 使う 使います 使っている', '持つ 持ちます 持っている 読む 読みます 読んでいる',
      '持つ 持ちます 持っている 作る 作ります 作っている',
      '勉強する 勉強します 勉強している 書く 書きます 書いている 読む 読みます 読んでいる 習う 習います 習っている 覚える 覚えます 覚えている',
      '見せる 見せます 見せている 見る 見ます 見ている 教える 教えます 教えている 伝える 伝えます 伝えている',
      '閉じる 閉じます 閉じている 見る 見ます 見ている',
      '開ける 開けます 開けている 閉じる 閉じます 閉じている 持ち上げる 持ち上げます 持ち上げている',
      '始める 始めます 始めている 書く 書きます 書いている 座る 座ります 座っている',
      '休む 休みます 休んでいる 座る 座ります 座っている ねる ねます ねている',
      '味見する 味見します 味見している 食べる 食べます 食べている 飲む 飲みます 飲んでいる',
      '作る 作ります 作っている 切る 切ります 切っている 混ぜる 混ぜます 混ぜている 焼く 焼きます 焼いている',
      '練習する 練習します 練習している 習う 習います 習っている 覚える 覚えます 覚えている おどる おどります おどっている', '習う 習います 習っている 覚える 覚えます 覚えている 歌う 歌います 歌っている',
      '買う 買います 買っている お金を払う お金を払います お金を払っている',
      '好き 好きです 大好き 大好きです ほしい ほしいです 要る 要ります',
      '見る 見ます 見ている 見かける 見かけます', '聞く 聞きます 聞いている 聞こえます',
      'かく かきます かいている 描く 描いている 書く 書きます 書いている 色をぬる 色をぬります 色をぬっている',
      'する します している たずねる たずねます たずねている', '止まる とまる',
    ],
  };
  const pictureConflicts = {};
  for (const [role, groups] of Object.entries(overlappingPictureLabels)) {
    const conflicts = new Map();
    for (const group of groups) {
      const labels = group.split(' ');
      for (const label of labels) {
        if (!conflicts.has(label)) conflicts.set(label, new Set());
        for (const other of labels) conflicts.get(label).add(other);
      }
    }
    pictureConflicts[role] = conflicts;
  }
  function pictureAlternatives(role, correct, ordered, limit) {
    const key = { 場所: 'place', 時: 'time', 述語: 'predicate', 述語の残り: 'predicate' }[role] ?? role;
    const conflicts = pictureConflicts[key];
    if (!conflicts) return ordered.slice(0, limit);
    const blocked = new Set(conflicts.get(correct));
    const selected = [];
    for (const label of ordered) {
      // Without a pointing gesture, "here" can fit any pictured location.
      if (blocked.has(label) || (label === 'ここ' && (key === 'P1' || key === 'place'))) continue;
      selected.push(label);
      if (selected.length === limit) break;
      for (const other of conflicts.get(label) ?? []) blocked.add(other);
    }
    return selected;
  }
  function choiceLabel(q, target, value) {
    // A Which question keeps its full phrase on the answer card and as the
    // selected value. The visible menu names the type of question consistently.
    const block = q.level === 3 && q.blocks[Number(target)];
    return q.question?.token === 'which' && block?.[0].startsWith('疑問主部＝') && value === block[2]
      ? questionChoices.which : value;
  }
  function predicateForm(q, [category, english]) {
    if (q.level === 1) {
      if (q.meaning === 'ongoing' || q.meaning === 'experience') return q.meaning;
      if (q.slots.support.en) return 'complement';
    } else {
      if (category === '述語の残り') return 'complement';
      const supports = q.blocks.filter(([role]) => predicateSupportRoles.includes(role));
      if (supports.some(([, en]) => /^(?:have|has)(?: not)?$/i.test(en))) return 'experience';
      if (supports.some(([, en]) => /^(?:am|is|are|was|were|be)(?: not)?$/i.test(en))) {
        return /^\w+ing(?: |$)/i.test(english) ? 'ongoing' : 'complement';
      }
    }
    return 'simple';
  }
  function advancedPredicateChoices(data, q, target, block) {
    const [category, , correct] = block;
    const form = predicateForm(q, block);
    const nearby = new Set();
    const other = new Set();
    for (const item of data.examples) {
      if (item.level !== q.level && !(q.level === 3 && item.level === 2)) continue;
      const pool = item.theme === q.theme ? nearby : other;
      for (const part of item.blocks) {
        const [role, , text] = part;
        if (role === category && predicateForm(item, part) === form && text && text !== correct && text !== 'する') {
          pool.add(text);
        }
      }
    }
    const seed = q.id + target;
    const ordered = [...new Set([...rotateChoices([...nearby], seed), ...rotateChoices([...other], seed)])];
    return [correct, ...pictureAlternatives(category, correct, ordered, 3)];
  }
  function advancedChoices(data, category, english, correct, seed) {
    const entries = Object.entries(data.level2Choices[category]);
    // Vary the distractors between exercises instead of always taking the first entries.
    const ordered = rotateChoices(distinctAlternatives(correct, entries
      .filter(([en]) => en !== english)
      .map(([, ja]) => ja)), seed);
    const limit = !correct || category === '助動詞' ? 4 : 3;
    const alternatives = pictureAlternatives(category, correct, ordered, limit);
    return correct ? [correct, ...alternatives] : alternatives;
  }
  const locationDistractors = {
    put: ['under the desk', 'on the shelf', 'in the box'],
    pour: ['into a bowl', 'into a bottle', 'into a pitcher'],
    bring: ['to the park', 'to the library', 'to the gym'],
    invite: ['to a picnic', 'to a concert', 'to a barbecue'],
    keep: ['in a drawer', 'in a jar', 'in a pouch'],
  };
  const recipientThingChoices = {
    give: { P1: ['me', 'him', 'her', 'the teacher'], P2: ['a flower', 'a ball', 'a book', 'a teddy bear'] },
    send: { P1: ['Dad', 'Mom', 'Grandpa', 'a friend'], P2: ['a photo', 'a book', 'a ball', 'a teddy bear'] },
    show: { P1: ['Mom', 'Grandpa', 'Grandma', 'me'], P2: ['a book', 'a ball', 'a teddy bear'] },
  };
  // Each row is one picture-menu vocabulary set. Overlapping descriptions
  // (e.g. 本 and 絵本) are still checked before the options are displayed.
  const pictureVocabulary = {
    P1: [
      '私 彼 彼女 あなた お母さん お父さん おじいちゃん おばあちゃん 友だち 先生 男の人 おとなりさん 新しいクラスメート 彼の友だち その女性 私たち あなたたち 彼ら',
      '公園 図書館 プール 学校 この部屋 森の中 海辺 ここ',
      'ホテルに テントに おばあちゃんの家に 小さな家に 海の近くに 公園の近くに',
      'おばあちゃんのところ 彼のところ 友だちのところ 先生のところ お母さんのところ おばさんのところ',
      'おにぎり バナナ パン クッキー サンドイッチ にんじん りんご 小さなりんご お弁当 いちご のり巻き おやつ バナナケーキ 小さなパン',
      'スープ カレー ごはん サラダ 卵 ソース',
      '水 牛乳 りんごジュース ぶどうジュース 冷たい水 ジュース スープ',
      'バナナの皮 みかんの皮 じゃがいもの皮 りんごの皮 桃の皮',
      'うさぎ ペンギン 猫 白い猫 鳥 小さな鳥 犬 小さな虫 自分たちの犬 ポニー 小さな馬',
      '歌 好きな歌 誕生日の歌 楽しい歌 新しい歌 音楽 ピアノの音 雨の音 ベルの音',
      'サッカー かくれんぼ カードゲーム 新しいゲーム ゲーム 新しいスポーツ パズル クイズ',
      'ダンス 新しいダンス サッカー かくれんぼ 新しいスポーツ ダンス大会',
      '英語 日本語 中国語 フランス語 算数 理科',
      '動物の本 短いお話 まんが 新聞 手紙 はがき 本 お気に入りの本 教科書 絵本',
      '名前 短い手紙 英語の単語 新しい単語 答え 宿題 買い物リスト 日記 詩',
      '「ねこ」を表す英単語 「いぬ」を表す英単語 「とり」を表す英単語 「さかな」を表す英単語',
      '先生の質問 かんたんな質問 最後の質問 クイズ 手紙 電話',
      'テレビ番組 アニメ サッカーの試合 劇 花火 手品',
      '絵 地図 花の絵 星の絵 魚の絵 赤い車の写真 猫の写真 花の写真',
      'ピアノ バイオリン 太鼓 ベル',
      '色鉛筆 鉛筆 消しゴム 定規 赤いペン 緑の鉛筆 新しい鉛筆 はさみ 絵の具',
      'ノート 紙 シール カード 青いカード 白い紙 新しいノート 絵はがき 切符',
      'ぼうし シャツ コート 靴下 赤いぼうし 紙のぼうし 青いシャツ 黄色いコート 上着 ヘルメット',
      '自転車 スクーター バス 赤いバス 小さなカート 小さなワゴン',
      'おもちゃの車 おもちゃの電車 ロボット 小さなロボット ボール 小さなボール 赤いボール',
      '赤いたこ 青いたこ 紙飛行機 風船 たこ 赤い風船 紙ひこうき 小さな旗',
      '机 いす テーブル 小さな机 黒板 本棚',
      'ドア 窓 ふた 工作の道具箱 お弁当箱',
      'コップ 小さなスプーン かご 箱 小さな箱 こわれた箱',
      '自分のかばん 自分たちのかばん かばん かご 箱 お弁当箱',
      '小さな石 木の葉 松ぼっくり 花 赤い葉っぱ 石 宝物',
      '月 星 虹 雪 雨のしずく 風 太陽のあたたかさ',
      'ドアのつまみ ハンドル おもちゃの車輪 青いボタン',
      '目 手 足 口 耳',
      '自分 自分たち 私 あなた 彼 彼女 それ 私たち あなたたち 彼ら',
      '小さな丘 木 はしご 階段',
      '綱 ロープ 線 小さな水たまり 落ちた枝',
      '新しい本のためにおこづかい 自転車のためにおこづかい ゲームのためにおこづかい カメラのためにおこづかい',
      '毛布 やわらかい毛布 シャツ コート 靴下',
      '自分の部屋 机 窓 黒板',
      '新しいゲーム チーム ダンスクラブ ゲーム 合唱団',
      '砂のお城 小さな家 高いタワー 雪だるま',
      'シートベルト ヘルメット コート 靴下',
      'タイマー ベル ピアノ 音楽',
      '時間割 地図 買い物リスト ノート',
      '傘 かさ かばん かご 赤い風船',
      'ビー玉 松ぼっくり 貝がら 小さな石',
    ],
    P2: [
      'ひとりで いっしょに お父さんと お母さんと 友だちと お姉さんと',
      'さえずっている ほえている 泣いている 笑っている',
      '部屋に入るために おもちゃを取り出すために 本を取り出すために 猫を外に出すために',
      '予定 答え 時刻 質問 名前 値段 住所 日付',
      '新しいゲーム 歌 ダンス 水泳 折り紙 チェス',
      'うれしい 悲しい 怒った様子 眠そう',
      'きれい 静か あたたかい状態 乾いた状態',
      'ポチ コロ モモ ハナ',
      'カード 手紙 写真 花 絵 ロボット シール 本 ボール 地図 くまのぬいぐるみ',
      'コップに ボウルに びんに ピッチャーに',
      '机の上に 棚の上に 箱の中に 机の下に 小さな箱に',
      '学校に 公園に 図書館に 体育館に',
      '誕生日会に ピクニックに コンサートに バーベキューに',
    ],
    place: [
      'ベンチに いすに 芝生に クッションに 階段に',
      'ドアのそばに 木の下に 先生のとなりに 門のそばに',
      '家で 学校で 図書館で お店で 公園で 駅で',
      'プールで 海で 湖で 川のそば 浜辺で',
      '校庭で 庭で 公園で 浜辺で 通りで ステージで',
      '台所で 居間で 部屋で 庭で 学校で 公園で',
      '机で テーブルで 流し台で ベンチで ソファで まな板の上で',
      '窓のそばで 本棚のそばで 木の下で ベンチで バス停で',
      'ベッドで テントで ふとんで ソファで ベンチで ハンモックで',
      '赤信号で バス停で 駅で お店で 通りで',
      '木に いすに 階段に 芝生に',
      '外 家で 学校で 図書館で お店で ここ',
    ],
    time: [
      '6時に 7時に 8時に 9時に', '日曜日に 土曜日に 月曜日に 金曜日に',
      '夏に 春に 秋に 冬に', '雨の日に 雪の日に 晴れの日に 風の強い日に',
      '今 昨日 明日 先週 来週 今日 昨夜 去年',
      '毎日 週に一度 年に一度 週末に 毎朝',
      '放課後に 登校前に 授業中に お昼ごはんのときに 授業の終わりに',
      '夕食のあとに 夕食の前に 朝食のときに 昼食の前に お昼ごはんのときに 朝ごはんに',
      '朝に 夜に 放課後に お昼ごはんのときに',
      '誕生日に 運動会の日に 登校初日に 新学期に 遠足の日に',
      '私の誕生日に 運動会の日に 登校初日に 土曜日に',
      '彼女の両手がふさがっているときに 工作が終わったら 願いごとをするときに 授業の終わりに 夕食のあとに',
      '願いごとをしたときに 工作が終わったら 夕食のあとに 放課後に',
    ],
  };
  // Some objects belong to several everyday categories. In a riding lesson,
  // a pony should be compared with other things a child can ride.
  const objectsByVerb = {
    move: '箱 いす 小さな机 スーツケース',
    stop: 'タイマー おもちゃの電車 音楽 おもちゃの車',
    start: 'ゲーム 宿題 パズル ダンス',
    jump: 'ロープ 小さな水たまり 線 落ちた枝',
    bake: 'パン クッキー バナナケーキ ピザ',
    mix: '卵 サラダ 生地 ソース',
    wash: '手 コップ りんご シャツ',
    feel: '風 雨のしずく 太陽のあたたかさ 冷たい空気',
    take: '赤い車の写真 猫の写真 花の写真 犬の写真',
    color: '花の絵 星の絵 魚の絵 船の絵',
    lift: 'かばん 箱 ふた スーツケース',
    fix: 'おもちゃの車 こわれた箱 ロボット 自転車',
    water: '花 苗 芝生 野菜',
    ride: '自転車 スクーター 小さな馬 スケートボード',
    climb: '木 はしご 小さな丘 階段',
    eat: 'おにぎり バナナ にんじん サンドイッチ',
    drink: '水 牛乳 りんごジュース ぶどうジュース',
    pour: '水 牛乳 ジュース スープ',
    taste: 'ソース スープ カレー サラダ',
    read: '本 新聞 手紙 はがき',
    write: '名前 買い物リスト 日記 詩',
    count: '星 ビー玉 カード 貝がら',
    study: '英語 算数 理科 日本語',
    speak: '英語 日本語 中国語 フランス語',
    practice: 'ピアノ 英語 ダンス バイオリン',
    learn: '新しい歌 新しい単語 新しいダンス 新しいゲーム',
    listen: '雨の音 ピアノの音 ベルの音 ラジオ番組',
    sing: '好きな歌 国歌 校歌 子守歌',
    watch: '劇 花火 手品 ダンス大会',
    see: '赤いバス 白い猫 小さな鳥 自転車',
    touch: 'やわらかい毛布 冷たい水 木の葉 小さな石',
    open: '窓 本 工作の道具箱 ドア',
    close: '窓 教科書 工作の道具箱 目',
    push: '青いボタン 小さなカート おもちゃの車 ドア',
    pull: '綱 小さなワゴン いす 小さなカート',
    turn: 'ハンドル ドアのつまみ おもちゃの車輪 鍵',
    join: 'ゲーム チーム ダンスクラブ 合唱団',
    wear: '赤いぼうし 青いシャツ 黄色いコート 靴下',
    clean: '机 黒板 自分の部屋 窓',
    check: '時間割 自分のかばん 答え 買い物リスト',
  };
  const vocabularyByAnswer = {};
  for (const [role, rows] of Object.entries(pictureVocabulary)) {
    const byAnswer = new Map();
    for (const row of rows) {
      const labels = row.split(' ');
      for (const label of labels) byAnswer.set(label, [...(byAnswer.get(label) ?? []), ...labels]);
    }
    vocabularyByAnswer[role] = byAnswer;
  }
  function choiceCandidates(data, q, role) {
    const block = q.level > 1 && q.blocks[Number(role)];
    const objectRole = block ? block[0] : role;
    let scene;
    if ((q.level === 1 || block) && (objectRole === 'P1' || objectRole === 'P2')) {
      scene = q.level === 1 ? q : data.examples.find(item => item.id === q.derivedFrom);
      let choices = scene?.frame === 'recipient-thing' && recipientThingChoices[scene.group];
      if (!scene && q.blocks.some(([category, en]) => category === '述語' && ['give', 'gives', 'gave', 'giving'].includes(en))) {
        choices = recipientThingChoices.give;
      }
      if (choices) {
        const correct = block ? block[2] : q.slots[objectRole].ja;
        const words = choices[objectRole];
        const options = words.map(en => data.level2Choices[objectRole][en]);
        const alternatives = distinctAlternatives(correct, options);
        return [correct, ...(scene?.group === 'show'
          ? pictureAlternatives(objectRole, correct, alternatives, 3)
          : alternatives.slice(0, 3))];
      }
      if (objectRole === 'P2' && scene?.frame === 'object-location' && locationDistractors[scene.group]) {
        const correct = block ? block[2] : q.slots.P2.ja;
        const locations = locationDistractors[scene.group]
          .map(en => data.level2Choices.P2[en]);
        return [correct, ...distinctAlternatives(correct, locations).slice(0, 3)];
      }
    }
    const menuRole = { 場所: 'place', 時: 'time' }[objectRole] ?? objectRole;
    const answer = block ? block[2] : q.slots?.[role]?.ja;
    if (scene?.group === 'pronouns-object' && menuRole === 'P1') return [...subjectChoices];
    if (!answer && (menuRole === 'P1' || menuRole === 'P2')) {
      return menuRole === 'P1' ? ['鉛筆', '定規', '消しゴム', '色鉛筆'] : ['本', 'ボール', '花', 'くまのぬいぐるみ'];
    }
    const related = vocabularyByAnswer[menuRole]?.get(answer);
    if (related) {
      const dictionaryRole = { place: '場所', time: '時' }[menuRole] ?? menuRole;
      const available = new Set(Object.values(data.level2Choices[dictionaryRole]));
      const base = scene?.group === 'tense-pictures' ? data.examples.find(item => item.id === scene.contrastFamily) : null;
      const verb = base?.slots.predicate.en ?? scene?.group ?? q.blocks?.find(([r]) => r === '述語')?.[1];
      let preferred = menuRole === 'P1' ? objectsByVerb[verb] : null;
      if (menuRole === 'P1' && verb === 'mix' && answer === '絵の具') preferred = '絵の具 インク 染料 色砂';
      if (menuRole === 'P1' && verb === 'wait' && answer === 'バス') preferred = 'バス 電車 タクシー 飛行機';
      if (menuRole === 'P1' && verb === 'close' && answer !== '目') preferred = '窓 ドア 引き出し カーテン';
      if (menuRole === 'P1' && verb === 'listen' && answer === '鳥') preferred = '鳥 犬 猫 小さな虫';
      const labels = preferred ? [...preferred.split(' '), ...related] : related;
      const alternatives = distinctAlternatives(answer, labels.filter(label => q.level === 1 || available.has(label)));
      return [answer, ...pictureAlternatives(menuRole, answer, alternatives, 3)];
    }
    if (targetRole(q, role) === 'S') {
      const subject = q.level === 1 ? q.slots.S.ja : block[2];
      return subject && !subjectChoices.includes(subject) ? [...subjectChoices, subject] : [...subjectChoices];
    }
    if (block && (block[0] === '述語' || block[0] === '述語の残り')) {
      return advancedPredicateChoices(data, q, role, block);
    }
    if (q.level === 3) {
      const token = q.question?.token;
      const [category, english, correct] = block ?? [role];
      if (Object.hasOwn(questionChoices, token) && (category === 'question-marker' || category.startsWith('疑問主部＝'))) {
        return Object.values({ ...questionChoices, [token]: correct });
      }
      if (category === 'support' || category === '疑問の支え' || category === 'be') {
        return [...new Set([...basicSupportChoices, correct])];
      }
      if (isSupportRole(category)) return advancedChoices(data, category, english, correct, q.id + role);
      const candidates = data.examples.filter(item => item.level === 3)
        .flatMap(item => item.blocks.filter(([role]) => role === category)
          .map(([, , text]) => text));
      const others = distinctAlternatives(correct, [...candidates, ...Object.values(data.level2Choices[category] ?? {})]);
      const alternatives = pictureAlternatives(category, correct, rotateChoices(others, q.id + role), correct ? 3 : 4);
      return [correct, ...alternatives].filter(Boolean);
    }
    if (q.level === 2) {
      const [category, english, correct] = block ?? [role];
      return advancedChoices(data, category, english, correct, q.id + role);
    }
    if (role === 'support') {
      return q.group === 'tense-pictures' ? [...basicSupportChoices, 'ことがある'] : [...basicSupportChoices];
    }
    const form = role === 'predicate'
      ? predicateForm(q, ['predicate', q.slots.predicate.en]) : null;
    const candidates = [...data.examples.filter(item => item.level === 1 && item.group === q.group),
      ...data.examples.filter(item => item.level === 1 && item.theme === q.theme),
      ...data.examples.filter(item => item.level === 1)];
    const correct = q.slots[role].ja;
    const labels = candidates.filter(item => {
      const slot = item.slots[role];
      if (q.group === 'tense-pictures' && slot.en === q.slots[role].en) return false;
      return !form || predicateForm(item, [role, slot.en]) === form;
    }).map(item => item.slots[role].ja);
    const ordered = distinctAlternatives(correct, labels);
    const alternatives = pictureAlternatives(role, correct, ordered, 3);
    return [correct, ...alternatives].filter(Boolean);
  }
  function choicesFor(data, q, role) {
    // Order by the displayed labels, including the shared label for Which questions.
    return choiceCandidates(data, q, role).sort((a, b) => {
      const left = choiceLabel(q, role, a);
      const right = choiceLabel(q, role, b);
      const last = preferredChoiceOrder.size;
      const rank = (preferredChoiceOrder.get(left) ?? last) - (preferredChoiceOrder.get(right) ?? last);
      return rank || japaneseOrder.compare(left, right) || (left < right ? -1 : Number(left > right));
    });
  }
  function choicesCorrect(q, choices) {
    return targetsFor(q).every(role => choiceMatches(q, choices, role));
  }
  function choiceMatches(q, choices, role) {
    if (q.level !== 1 && advancedOptionalRoles.includes(role)) return !choices[role];
    if (q.level !== 1) return choices[role] === q.blocks[Number(role)][2];
    if (['support', 'P1', 'P2', 'place', 'time'].includes(role) && !q.slots[role].ja) return !choices[role];
    return Object.hasOwn(choices, role) && choices[role] === q.slots[role].ja;
  }
  function enabledTargets(q, filled) {
    const targets = targetsFor(q).filter(id => q.level === 1 ? q.slots[id].ja : !advancedOptionalRoles.includes(id));
    if (q.level === 3) {
      const firstEmpty = targets.findIndex(id => !filled.includes(id));
      return firstEmpty < 0 ? targets : targets.slice(0, firstEmpty + 1);
    }
    const opening = targets.filter(id => targetRole(q, id) === 'S');
    if (opening.some(id => !filled.includes(id))) return opening;
    if (q.level === 2) {
      const support = targets.filter(id => isSupportRole(targetRole(q, id)));
      const firstEmpty = support.findIndex(id => !filled.includes(id));
      if (support.length > 1 && firstEmpty >= 0) {
        return [...opening, ...support.slice(0, firstEmpty + 1)];
      }
    }
    const predicates = targets.filter(id => {
      const role = targetRole(q, id);
      return predicateRoles.has(role) || (q.level === 2 && role === '頻度');
    });
    const missingPredicate = predicates.some(id => !filled.includes(id));
    return missingPredicate ? [...opening, ...predicates] : targets;
  }
  function place(q, placements, index, target) {
    const cards = cardsFor(q);
    if (!Number.isInteger(index) || !cards[index] || (target !== '' && !targetsFor(q).includes(target))) return placements;
    const next = cards.map((_, i) => placements[i] || '');
    if (target !== '') next.forEach((value, i) => { if (i !== index && value === target) next[i] = ''; });
    next[index] = target;
    return next;
  }
  function visibleExamples(data, filters) {
    const term = filters.search.trim().toLowerCase();
    const levels = filters.levels ?? [filters.level];
    return data.examples.filter(q => levels.includes(q.level) &&
      (q.level !== 1 || filters.group === 'all' || q.group === filters.group) &&
      (!term || [q.ja, q.en, q.focus || '', q.id].some(s => s.toLowerCase().includes(term))));
  }
  function sceneExamples(visible, theme) {
    return theme === 'all' ? visible : visible.filter(q => q.theme === theme);
  }
  function practiceSets(lessons) {
    const count = Math.ceil(lessons.length / 10);
    return Array.from({ length: count }, (_, index) =>
      lessons.slice(Math.ceil(index * lessons.length / count), Math.ceil((index + 1) * lessons.length / count)));
  }
  function practiceCourse(data, filters) {
    const visible = visibleExamples(data, filters);
    const byTheme = new Map([['all', visible]]);
    for (const theme of data.themes) byTheme.set(theme.id, []);
    for (const q of visible) byTheme.get(q.theme).push(q);
    const matching = byTheme.get(filters.sceneTheme);
    const mini = filters.courseView === 'mini';
    return { mini, byTheme, matching, sets: practiceSets(matching), eligible: mini ? matching : visible };
  }
  function coursePosition(course, current) {
    const setIndex = Math.max(0, course.sets.findIndex(set => set.some(q => q.id === current.id)));
    const lessons = course.mini ? (course.sets[setIndex] ?? []) : course.eligible;
    return { lessons, setIndex, index: navigationIndex(lessons, current) };
  }
  function englishReview(q) {
    return {
      id: q.id + '-english', level: 3, review: true,
      blocks: cardsFor(q).filter(card => card.en).map(card => [card.role, card.en, card.en])
    };
  }
  function restore(data, saved) {
    const ids = new Set(data.examples.map(q => q.id));
    const initial = { current: data.examples[0].id, completed: [], seenGuides: [], level: 1, group: 'go', search: '', mode: 'cards' };
    if (!saved || saved.version !== 1) return initial;
    initial.completed = [...new Set(Array.isArray(saved.completed) ? saved.completed.filter(id => ids.has(id)) : [])];
    if (Array.isArray(saved.seenGuides)) initial.seenGuides = data.levels.map(level => level.id).filter(id => saved.seenGuides.includes(id));
    if ([1, 2, 3].includes(saved.level)) initial.level = saved.level;
    if (saved.mode === 'select') initial.mode = 'select';
    if (saved.group === 'all' || data.groups.some(g => g.key === saved.group)) initial.group = saved.group;
    if (typeof saved.search === 'string') initial.search = saved.search.slice(0, 200);
    if (ids.has(saved.current)) initial.current = saved.current;
    else {
      const nextLesson = {
        'build-bring-3': 'build-send-1',
        'build-bring-3-ongoing': 'build-send-1',
        'build-bring-3-past': 'build-send-1',
        'level3-who-ing-bring-3-ongoing': 'level3-who-ing-teach-1-ongoing',
        'level3-when-did-bring-3-past': 'level3-when-did-thank-1-past',
      }[saved.current];
      if (ids.has(nextLesson)) initial.current = nextLesson;
    }
    return initial;
  }
  function navigationIndex(visible, q) {
    const direct = visible.findIndex(item => item.id === q.id);
    return direct >= 0 ? direct : visible.findIndex(item => item.id === q.contrastFamily);
  }
  // Stable shuffling makes a retry familiar without presenting the answer in order.
  function shuffledIndices(q) {
    const indices = cardsFor(q).map((_, i) => i);
    let seed = [...q.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 17);
    for (let i = indices.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (indices.length > 1 && indices.every((value, i) => value === i)) indices.push(indices.shift());
    return indices;
  }
  return { roles, cardsFor, targetsFor, targetRole, isSupportRole, seatAfter, expectedTarget, wrongCardTargets, isCorrect, choicesFor, choiceLabel, choicesCorrect, choiceMatches, enabledTargets, place, visibleExamples, sceneExamples, practiceSets, practiceCourse, coursePosition, englishReview, restore, shuffledIndices, navigationIndex };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Construction;
