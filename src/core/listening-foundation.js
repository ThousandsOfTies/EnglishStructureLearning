'use strict';
const ConstructionListeningFoundation = (() => {
  // Each row is a shared board in screen order. Compare a single change when
  // possible, otherwise two pairs, without borrowing more advanced sentences.
  const rows = [
    // Start with the same two actions for each speaker, then roles and states.
    'intro-swim-i intro-swim-you intro-cry pair-cry',
    'intro-library-helper intro-teammate intro-student intro-helper',
    'intro-happy-you intro-happy-i intro-busy pair-basic-06',
    'intro-sleepy intro-tired intro-quiet-we intro-ready',

    // Place and preference. Keep all four location pictures in their level.
    'intro-here intro-home intro-cat-there intro-ball-chair',
    'intro-like-i intro-like-they intro-love pair-simple-48',
    'intro-like-you pair-simple-43 pair-simple-52 pair-simple-55',

    // Games, movement and everyday activities.
    'intro-soccer intro-soccer-she intro-cards pair-simple-56',
    'intro-ride pair-simple-04 intro-fly pair-simple-40',
    'intro-jump intro-jump-over intro-kick intro-ride-pony',
    'intro-walk-to intro-walk-through pair-base-22 intro-school-by-bus',
    'intro-climb intro-follow intro-dance intro-swim-she',
    'intro-run intro-walk intro-sit intro-stop-walking',
    'intro-wake intro-sleep intro-rest intro-stand',
    'intro-cold intro-fine intro-game-fun intro-soup-good',
    'intro-tall intro-mine intro-big-dog intro-age',
    'intro-watch-soccer intro-join intro-start intro-fix',

    // Music, possessions, school and crafts.
    'intro-piano intro-violin intro-dance-to intro-hear',
    'intro-practice-piano pair-simple-58 intro-sing pair-simple-46',
    'intro-listen intro-practice intro-listen-birds intro-hear-birds',
    'pair-name-ball pair-name-book pair-location-ruler pair-location-scarf',
    'intro-write intro-spell intro-use intro-scissors',
    'intro-draw-myself intro-paint intro-color pair-simple-57',
    'intro-water pair-simple-34 intro-touch intro-find',
    'intro-make-hat pair-simple-23 intro-build pair-base-31',
    'intro-learn pair-simple-q-did-sing-at-school intro-sing-with intro-teach',

    // Food, perception and handling objects.
    'intro-wash pair-basic-04 pair-basic-17 intro-drink',
    'intro-eat pair-simple-30 pair-simple-q-do-eat-lunch-at-school pair-simple-what-do-eat-at-home',
    'intro-cook intro-bake intro-make-sushi pair-simple-51',
    'intro-taste intro-mix intro-peel intro-share',
    'intro-look intro-look-at-me intro-see pair-simple-45',
    'intro-see-birds pair-simple-76 intro-photo intro-feel',
    'intro-open intro-close pair-simple-32 intro-cut',
    'intro-push intro-pull intro-turn intro-stop',
    'intro-carry intro-carry-my-bag intro-hold pair-simple-38',
    'intro-hold-ball intro-hold-ball-plural intro-move intro-lift',

    // Clothes and travel. All four choices for the seat-belt prompt start with You.
    'intro-wear pair-base-21 pair-base-29 pair-simple-62',
    'intro-helmet intro-fasten intro-umbrella pair-simple-39',
    'intro-take-bus intro-wait intro-come intro-come-to',
    'intro-check pair-basic-08 intro-clean intro-change',
    'intro-stay intro-stay-at intro-live intro-live-near',
    'intro-buy intro-pay intro-save intro-get',
    'intro-school pair-simple-61 intro-meet intro-visit',

    // People, companions, purposes and recipients.
    'intro-call pair-simple-09 intro-talk intro-thank',
    'intro-help intro-help-you intro-have intro-many-books',
    'intro-soccer-with-friends intro-cards-with-friends intro-share-with intro-invite',
    'intro-cook-with intro-bake-with intro-fix-with intro-buy-with',
    'intro-start-alone intro-try intro-count intro-study',
    'pair-simple-17 pair-simple-36 intro-turn-to intro-lift-to',
    'intro-pour intro-put intro-lift-together intro-bring',

    // The flower family contrasts both the subject and the recipient.
    'intro-flower intro-flower-she-us intro-flower-we-him intro-flower-he-us',
    'pair-simple-10 pair-simple-06 intro-send intro-show',
    'intro-tell intro-ask intro-answer intro-speak',
    'intro-make-happy intro-keep intro-call-name intro-keep-in',
    'intro-make-by-folding pair-basic-12 intro-open-with-key intro-save-for',

    // Reading, drawing and choosing objects.
    'pair-basic-18 pair-simple-05 intro-draw pair-base-20',
    'pair-simple-20 intro-read pair-simple-49 pair-simple-q-do-read-picture-books-at-home',
    'intro-choose pair-simple-54 intro-many-stickers intro-want',

    // Colors, ownership, prices, lengths and positions.
    'pair-choice-ball pair-choice-book pair-choice-cup pair-choice-umbrella',
    'pair-choice-bag pair-choice-cap pair-choice-pencil pair-choice-toy-car',
    'pair-choice-watch pair-choice-shoe pair-color-pencil pair-color-toy-car',
    'pair-owner-ball pair-owner-book pair-owner-cup pair-owner-pencil',
    'pair-owner-cap pair-location-cap pair-owner-toy-car pair-location-toy-car',
    'pair-price-ball pair-price-book pair-price-cup pair-price-umbrella',
    'pair-price-bag pair-price-cap pair-simple-16 pair-simple-33',
    'pair-length-pencil pair-length-toy-car pair-length-watch pair-length-shoe',
    'pair-location-book pair-location-cup pair-location-bag pair-location-pencil',
    'pair-owner-watch pair-location-watch intro-your-bag intro-heavy',
    'pair-location-umbrella pair-location-shoe pair-owner-umbrella pair-owner-shoe',
    'pair-color-cup pair-color-umbrella pair-color-bag pair-color-cap',

    // Relationships, dates, times and distances.
    'pair-identity-0 pair-identity-1 pair-identity-6 pair-identity-7',
    'pair-identity-2 pair-identity-3 pair-identity-4 pair-identity-5',
    'pair-date-0 pair-clock-0 pair-date-1 pair-clock-1',
    'pair-date-2 pair-clock-2 pair-date-3 pair-clock-3',
    'pair-date-4 pair-clock-4 pair-date-5 pair-clock-5',
    'pair-distance-school pair-distance-park pair-distance-library pair-distance-station',
    'pair-distance-beach pair-distance-supermarket pair-length-ruler pair-length-scarf',
    'level3-18 level3-19 level3-77 level3-78',
  ];

  function foundationGroups({ registerRows, register, boards, byId }) {
    registerRows(rows, 1);

    // “You read a book.” and “You read books.” have the same illustration.
    // Keep it in the same position and use the matching caption for each prompt.
    const reading = boards.get('pair-simple-20');
    if (reading) register(reading.map(q => q.id === 'pair-simple-20' ? byId.get('pair-simple-37') : q), 1);
  }

  return { foundationGroups };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionListeningFoundation;
