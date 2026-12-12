"""Units, verb groups and illustrated settings in source-curriculum order."""

# Lesson list headings. Level 2 follows tense x support, Level 3 the question part.
UNITS = {
    'degree': 'かもしれない・できる・おすすめ・必要',
    'not-routine': 'ふだん〜しない',
    'not-past': '〜しなかった',
    'not-ongoing': '今〜していない',
    'not-state': '〜ではない・〜ではなかった',
    'not-experience': '〜したことがない',
    'frequency': 'いつも・よく・ときどき・たいてい',
    'whether': 'かどうか（はい・いいえで答える）',
    'what': 'なに（何）',
    'who': 'だれ（誰）',
    'where': 'どこ（何処）',
    'when': 'いつ（何時）',
    'which': 'どれ・どの',
    'why': 'なぜ（何故）',
    'how': 'どう',
    'whose': 'だれの',
    'there': 'ほら、いる・あるのは（There）',
}


# Keep the connectors used by the teaching model with the predicate. A
# setting can stay together in the place slot, such as 'run in the park'.
CONNECTORS = {
    'go': ('to ',), 'come': ('to ',),
    'walk': ('to ', 'through '), 'jump': ('over ',),
    'wait': ('for ',), 'listen': ('to ',), 'look': ('at ',),
    'talk': ('with ',), 'call': (), 'pay': ('for ',),
    'dance': ('to ',),
}
SETTING_VERBS = {'run', 'swim', 'sit', 'stand', 'sleep', 'rest'}
SCHOOL_VERBS = {'write', 'draw', 'color', 'count', 'study', 'learn', 'spell',
                'answer', 'ask', 'thank', 'join', 'teach'}
OUTDOOR_VERBS = {'jump', 'fly', 'ride', 'climb', 'find'}
NO_DEFAULTS = {'go', 'come', 'walk', 'stay', 'live', 'like', 'love', 'want',
               'need', 'see', 'hear', 'feel', 'visit', 'meet', 'call', 'save'}


# Scene wording applied after the default place and time. Variant keys use
# the one-based number in the exercise ID.
SCENE_CONTEXTS = {
    'bring': {'place': ('学校に', 'to school'), 'time': ('毎日', 'every day')},
    'put': {'time': ('放課後に', 'after school')},
    'wake': {'place': ('家で', 'at home')},
    'eat': {'place': ('家で', 'at home')},
    'wait': {'time': ('放課後に', 'after school')},
    'play': {'place': ('公園で', 'in the park')},
    'hold': {'place': ('外で', 'outside')},
    'take': {'place': ('通りで', 'on the street')},
    'invite': {'place': ('家で', 'at home'), 'time': ('放課後に', 'after school')},
    'teach': {'place': ('家で', 'at home'), 'time': ('放課後に', 'after school')},
    'follow': {'place': ('公園で', 'in the park')},
    'try': {'place': ('学校で', 'at school')},
    'wear': {'place': ('公園で', 'in the park'), 'time': ('日曜日に', 'on Sundays')},
    'buy': {'place': ('お店で', 'at a shop')},
    'pay': {'place': ('お店で', 'at a shop')},
}
VARIANT_CONTEXTS = {
    ('pull', 1): {'place': ('校庭で', 'on the school field')},
    ('close', 1): {'place': ('', '')},
    ('close', 2): {'place': ('', '')},
    ('start', 3): {'P2': ('ひとりで', 'by myself'), 'place': ('', '')},
    ('count', 1): {'place': ('庭で', 'in the garden'), 'time': ('夜に', 'at night')},
    ('look', 1): {'place': ('庭で', 'in the garden'), 'time': ('夜に', 'at night')},
    ('play', 3): {'place': ('家で', 'at home')},
    ('open', 1): {'place': ('学校で', 'at school'), 'time': ('昼食のときに', 'at lunchtime')},
    ('ask', 2): {'place': ('家で', 'at home'), 'time': ('夕食のあとに', 'after dinner')},
    ('thank', 2): {'place': ('家で', 'at home'), 'time': ('夕食のあとに', 'after dinner')},
    ('build', 1): {'place': ('浜辺で', 'on the beach')},
    ('clean', 3): {'place': ('学校で', 'at school'), 'time': ('放課後に', 'after school')},
    ('pay', 1): {'place': ('駅で', 'at the station')},
}


# Settings visible in the existing pictures of these activities.
PICTURED_PLACES = {
    ('台所で', 'in the kitchen'): 'cook-1 cook-2 cook-3 bake-1 bake-2 bake-3 taste-3 mix-1',
    ('流し台で', 'at the sink'): 'wash-1 wash-2 wash-3',
    ('テーブルで', 'at the table'): 'drink-3 taste-2 cut-2',
    ('窓のそばで', 'by the window'): 'drink-1 taste-1 mix-2',
    ('まな板の上で', 'on a cutting board'): 'cut-1 cut-3',
    ('本棚のそばで', 'by the bookcase'): 'mix-3 share-2',
    ('', ''): 'drink-2 share-3',
    ('机で', 'at a desk'): 'start-2 practice-2',
    ('居間で', 'in the living room'): 'watch-1 watch-2 watch-3 practice-3 start-1 share-1',
    ('ソファで', 'on the sofa'): 'read-1',
}
PLACE_BY_SCENE = {scene: place for place, scenes in PICTURED_PLACES.items() for scene in scenes.split()}
