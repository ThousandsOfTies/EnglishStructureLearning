"""Generate the construction curriculum from authored scenes and lessons."""
from curriculum_text import SLOTS as SOURCE_SLOTS

PRACTICE_SLOTS = ('S', 'support', *SOURCE_SLOTS[1:])
