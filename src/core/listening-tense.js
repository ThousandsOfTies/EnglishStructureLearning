'use strict';

const ConstructionListeningTense = (() => {
  // The remaining lessons have no full tense series. Read each row as a
  // 2 x 2 board. Earlier lessons can supply a contrast without being reassigned.
  const comparisons = [
    // Present states: hear / see / feel, preferences, wants and needs.
    'build-hear-1 build-hear-2 build-see-3 build-see-2',
    'build-hear-3 build-feel-1 build-love-2 build-love-1',
    'build-feel-2 build-feel-3 build-like-3 build-love-3',
    'build-like-1 intro-like-you build-like-2 pair-simple-43',
    'build-want-1 build-want-3 build-need-1 build-need-2',
    'build-want-2 pair-simple-16 intro-scissors build-need-3',
    'build-live-1 build-live-2 build-live-3 intro-stay-at',
    'build-call-3 intro-keep-in intro-make-happy build-keep-1',
    'build-see-1 pair-scene-45 pair-scene-76 intro-see-birds',
    'location-here-past location-home-past location-cat-there-past location-ball-chair-past',
    'level3-18 level3-19 level3-79 level3-77',

    // Compare who did what in a shared setting or at the same time.
    'pair-base-11 pair-scene-02 pair-scene-40 build-jump-3',
    'pair-base-12 pair-scene-56 build-make-1 build-play-3',
    'pair-base-17 pair-scene-30 pair-basic-17 pair-simple-30',
    'pair-basic-04 pair-basic-08 pair-base-04 pair-base-08',
    'pair-base-18 build-read-3 pair-scene-05 pair-scene-49',
    'intro-soccer intro-stop-walking pair-scene-21 pair-base-26',
    'pair-base-06 build-be-adjective-2 pair-scene-03 pair-scene-64',
    'pair-base-09 pair-scene-10 build-give-1 pair-scene-06',
    'pair-scene-20 pair-scene-74 pair-scene-q-do-read-picture-books-at-home build-read-2',
    'pair-scene-07 build-play-2 build-jump-2 build-fly-3',
    'pair-scene-22 pair-scene-08 build-clean-2-past build-clean-2',
    'pair-scene-q-do-eat-lunch-at-school pair-scene-what-do-eat-at-home pair-simple-q-do-eat-lunch-at-school pair-simple-what-do-eat-at-home',
    'pair-simple-q-did-sing-at-school build-learn-1 pair-scene-q-did-sing-at-school build-learn-1-past',
    'pair-scene-46 build-sing-2-past pair-simple-46 intro-sing',
    'pair-scene-q-can-sing-with-a-friend build-teach-2 build-sing-3 build-talk-1',
    'build-call-1 pair-scene-09 build-visit-1 build-visit-2',
    'pair-scene-34 pair-scene-67 pair-simple-34 intro-school-by-bus',
    'build-use-1 build-use-2 pair-scene-55 build-turn-1',

    // Same two actions, with and without the progressive or past form.
    'pair-scene-37 pair-crying pair-simple-37 pair-cry',
    'pair-simple-38 pair-simple-62 pair-scene-38 pair-scene-62',
    'pair-scene-51 pair-scene-57 pair-simple-51 pair-simple-57',
    'pair-simple-54 intro-open-with-key pair-scene-54 pair-scene-68',
    'pair-scene-61 build-go-2-past pair-simple-61 build-go-2',
    'intro-sleepy intro-game-fun pair-scene-63 pair-scene-66',
  ];

  function tenseGroups({ examples, register, registerRows }) {
    const families = new Map();
    const pronouns = new Map();
    for (const q of examples) {
      if (q.level !== 2) continue;
      if (q.pronounFocus) {
        const category = q.pronounFocus.category;
        if (!pronouns.has(category)) pronouns.set(category, []);
        pronouns.get(category).push(q);
      } else if (q.contrastFamily) {
        if (!families.has(q.contrastFamily)) families.set(q.contrastFamily, new Map());
        families.get(q.contrastFamily).set(q.meaning, q);
      }
    }
    // Ordinary present, progressive, past, present perfect. Where there is no
    // progressive (e.g. find or be), compare a different present in that slot.
    for (const forms of families.values()) {
      if (!forms.has('experience')) continue;
      const present = forms.get('routine') ?? forms.get('state');
      let contrast = forms.get('ongoing');
      if (!contrast && present) {
        const peers = examples.filter(q => q.level === 2 && q !== present &&
          q.group === present.group && q.meaning === present.meaning);
        contrast = peers.find(q => q.slots.S.en === present.slots.S.en) ?? peers[0];
      }
      register([present, contrast, forms.get('past'), forms.get('experience')], 2, forms.values());
    }
    // Two panels per pronoun category. Singular and plural "you" can sound
    // identical, so they always belong on separate panels. No independent "its".
    for (const group of pronouns.values()) {
      const [first, you, he, she, ...plural] = group.sort((a, b) => a.variant - b.variant);
      register([first, you, he, she], 2);
      register(plural.length === 3 ? [first, ...plural] : plural, 2);
    }
    registerRows(comparisons, 2);
  }
  return { tenseGroups };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionListeningTense;
