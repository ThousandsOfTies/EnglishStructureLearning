'use strict';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function attachIllustrations(examples, { images, details }) {
  for (const q of examples) {
    const illustration = images[q.id];
    if (illustration) {
      const revision = illustration.revision ? `?v=${encodeURIComponent(illustration.revision)}` : '';
      q.image = illustration.file + revision;
      q.imageAlt = illustration.alt;
      // Both the statement and its question share the same post-answer pictures.
      const base = images[q.practiceBaseId ?? q.id];
      if (base?.compareWith) {
        q.comparisonPictures = [base, ...base.compareWith.map(key => details[key])];
      }
      q.clockHour = illustration.clockHour;
      q.eventDate = illustration.eventDate;
      q.imageQuestionMark = illustration.questionMark;
      q.imageSpeakerPose = illustration.speakerPose;
      q.imageSpeakerPlacement = illustration.speakerPlacement;
      q.imageSpeakerCompanion = illustration.speakerCompanion;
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
}

function createSceneArtwork(esc = escapeHtml) {
  const visualKeys = new Map();
  function routineCalendar(symbol, label) {
    return `<span class="day-calendar routine-calendar" role="img" aria-label="${label}"><b class="routine-cue" aria-hidden="true">${symbol}</b></span>`;
  }
  const hours = new Map([['at six', 6], ['at seven', 7], ['at eight', 8]]);
  const hourMarks = Array.from({ length: 12 }, (_, i) =>
    `<path d="M32 5v3" transform="rotate(${i * 30} 32 32)"/>`).join('');
  function hourClock(hour) {
    const unknown = hour === '?';
    const center = unknown
      ? '<text x="32" y="47" fill="#163745" stroke="none" text-anchor="middle" font-family="Arial,sans-serif" font-size="42" font-weight="bold">?</text>'
      : `<path class="minute-hand" d="M32 32V11" stroke-width="3"/>
         <path class="hour-hand" d="M32 32V17" stroke-width="4.2" transform="rotate(${hour * 30} 32 32)"/>
         <circle cx="32" cy="32" r="2.3" fill="#163745"/>`;
    const clock = `<svg class="event-clock hour-clock" viewBox="0 0 64 64" aria-hidden="true" stroke="#163745" stroke-linecap="round">
      <circle cx="32" cy="32" r="30" fill="white" stroke-width="2"/>
      <g stroke-width="2">${hourMarks}</g>
      ${center}
    </svg>`;
    return routineCalendar(clock, unknown ? '文字盤に「？」がある時計' : `${hour}時の時計`);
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
  const sunrise = `
          <rect x="14" y="16" width="36" height="32" rx="5" fill="#93D0E0"/>
          <circle cx="32" cy="35" r="8" fill="#ffda43"/>
          <path d="M32 20v4m-12 1 3 3m21-3-3 3" fill="none" stroke="#ffea81" stroke-width="2" stroke-linecap="round"/>
          <path d="M14 34l6-6 13 13 12-14 5 5v11q0 5-5 5H19q-5 0-5-5Z" fill="#38774e"/>
          <path d="m14 40 8-6 10 8 14-10 4 4v7q0 5-5 5H19q-5 0-5-5Z" fill="#214b3b"/>`;
  const sunriseLabel = '明るい青空の下、山の谷間から昇る朝日';
  function calendarFor(q) {
    if (q.eventDate) {
      const date = esc(q.eventDate);
      const monthDay = date.replace(/^(\d+)月(\d+)日$/, '$1/$2');
      return routineCalendar(`<span class="event-date">${monthDay}</span>`, `${date}のカレンダー`);
    }
    const time = sceneTime(q);
    const hour = q.clockHour ?? hours.get(time);
    if (hour !== undefined) return hourClock(hour);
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
      'on sports day': ['🏳️🏃', '旗の下で走る運動会の選手'],
      'on my birthday': ['🎂', 'ろうそくの立った誕生日ケーキ'],
      'on birthdays': ['🎂', 'ろうそくの立った誕生日ケーキ'],
      'in summer': ['🌞🏖️', '太陽と夏のビーチ'],
      'on rainy days': ['🌧️☔', '雨雲と傘'],
      'at night': [eventClock('night', 90), '時計の針が月と星を描いた夜の時間帯を指している'],
      'before dinner': [eventClock('dinner', -16), '時計の針が夕食の時間帯の少し手前を指している'],
      'at breakfast': [eventClock('breakfast', 14), '時計の針がトーストを描いた朝食の時間帯の中を指している'],
      'for breakfast': [eventClock('breakfast', 14), '朝食のトーストと時計'],
      'before lunch': [eventClock('lunch', -16), '時計の針がお弁当の手前を指している'],
      'in the morning': [
        `<svg class="morning-sun" viewBox="14 14 36 36" aria-hidden="true">${sunrise}</svg>`,
        sunriseLabel,
      ],
      'before school': [eventClock('school', 45), '時計の針が学校の時間帯の少し手前を指している'],
      'at lunchtime': [eventClock('lunch', 180), 'お弁当と12時を指す時計'],
      'every morning': [
        `<svg class="morning-cycle" viewBox="0 0 64 64" aria-hidden="true">${sunrise}
          <path d="M50 14a25 25 0 1 0 7 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
          <path d="m54 20-14-6 10-7z" fill="currentColor"/>
        </svg>`,
        sunriseLabel + 'をぐるりと囲む矢印',
      ],
      'on weekends': [`<span class="weekend-symbols">🪐${sundaySun}</span>`, '土曜と日曜を表す土星と明るい黄色の太陽'],
      'after school': [eventClock('school', -65), '時計の針が学校の時間帯を過ぎている'],
      'after dinner': [eventClock('dinner', 77), '時計の針が夕食の時間帯を過ぎている'],
      'at the end of class': [eventClock('school', -90), '時計の針が校舎を描いた緑色の時間帯の終わりを指している'],
      'in class': [eventClock('school', 110), '時計の針が校舎を描いた緑色の時間帯の中を指している'],
    };
    if (Object.hasOwn(routineCues, time)) return routineCalendar(...routineCues[time]);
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
  function speakerCompanion(person, placement = 'left') {
    const portrait = person === 'boy' ? 'original-scenes/boyposes.png' : 'set-01/08-purple-girl-listening.png';
    return `<span class="scene-companion" data-person="${esc(person)}" data-placement="${esc(placement)}" aria-hidden="true"><img src="assets/character-materials/${portrait}" alt=""></span>`;
  }
  function sceneArtwork(img, q) {
    const wordOrigin = q.wordCardOrigin ?? q.wordBookOrigin;
    if (!q.imageQuestionMark && !q.imageSpeakerPose && !q.imageSpeakerCompanion && !q.pictureDetail && !q.pictureFrequency && !q.handwriting && !wordOrigin && !q.letterCards && !q.subjectPointer && !q.perfectTrail) return img;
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
      ${q.imageSpeakerCompanion ? speakerCompanion(q.imageSpeakerCompanion, q.imageSpeakerPlacement) : ''}
      ${q.pictureFrequency ? `<span class="picture-frequency" style="--frequency-columns:${q.pictureFrequency.length / 2}" role="img" aria-label="${q.pictureFrequency.length}回中${[...q.pictureFrequency].filter(x => x === '1').length}回">${[...q.pictureFrequency].map(x=>`<i>${x === '1' ? '✓' : ''}</i>`).join('')}</span>` : ''}
      ${pictureDetail(q.pictureDetail, q.detailSide)}
    </div>`;
  }
  function sceneTime(q) {
    return q.question?.token === 'when' ? 'when' : q.slots?.time.en ?? q.blocks.find(([role]) => role === '時')?.[1];
  }
  function illustratedScene(q) {
    const img = `<img class="scene-illustration" src="${esc(q.image)}" alt="${esc(q.imageAlt)}" width="860" height="644">`;
    return `
      <div class="scene-visual">
        ${sceneArtwork(img, q)}
        ${calendarFor(q)}
      </div>`;
  }
  function preparePicture(q) {
    const holder = document.createElement('div');
    holder.innerHTML = q.image ? illustratedScene(q) : `<div class="scene-pending japanese">${esc(q.ja)}</div>`;
    const element = holder.firstElementChild;
    const picture = { element, decoding: null };
    const images = [...element.querySelectorAll('img')];
    if (images.length) {
      picture.decoding = Promise.allSettled(images.map(img => img.decode())).then(() => {
        picture.decoding = null;
      });
    }
    return picture;
  }
  function visualKey(q) {
    if (!visualKeys.has(q.id)) {
      const art = sceneArtwork(q.image.split('?')[0], q);
      visualKeys.set(q.id, art.replace(/aria-label="[^"]*"/g, '') + calendarFor(q));
    }
    return visualKeys.get(q.id);
  }
  return { illustratedScene, sceneArtwork, visualKey, preparePicture };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { attachIllustrations, createSceneArtwork };
