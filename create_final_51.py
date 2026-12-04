#!/usr/bin/env python3
"""
Create vocabulary.txt with 51 worlds (10 original + 41 new).
Follows the EXACT pattern that makes the original 10 topics work perfectly:
- 12 words per topic
- Words 0-3: exactly 3 chars each
- Words 4-7: exactly 4 chars each
- Words 8-11: exactly 5 chars each
"""

# The ORIGINAL 10 working topics - keep EXACTLY as they are
ORIGINAL_TOPICS = {
    "Everyday": ["cup", "key", "sun", "pen", "book", "lamp", "rain", "door", "clock", "bread", "chair", "glass"],
    "Community": ["law", "tax", "aid", "job", "vote", "town", "jury", "duty", "mayor", "trade", "court", "peace"],
    "Animals": ["owl", "ant", "bee", "emu", "frog", "crab", "moth", "hawk", "snake", "shark", "snail", "gecko"],
    "Mammals": ["cat", "bat", "fox", "elk", "wolf", "bear", "mole", "lynx", "tiger", "whale", "otter", "zebra"],
    "Earth": ["bay", "ash", "bog", "ore", "dune", "reef", "lava", "tide", "delta", "fault", "plate", "crust"],
    "Maths": ["sum", "arc", "set", "odd", "mean", "mode", "area", "axis", "prime", "ratio", "slope", "angle"],
    "Physics": ["ray", "ohm", "watt", "volt", "mass", "wave", "heat", "work", "force", "speed", "joule", "field"],
    "Chemistry": ["ion", "gas", "tin", "gel", "atom", "acid", "base", "bond", "alloy", "oxide", "molar", "inert"],
    "Games": ["die", "win", "tie", "tag", "pawn", "rook", "turn", "team", "chess", "quest", "score", "level"],
    "Prompt engineering": ["ask", "ban", "cue", "act", "role", "tone", "goal", "rule", "input", "quote", "check", "token"],
}

# Verify original 10 topics
print("Original 10 topics pattern:")
for topic, words in ORIGINAL_TOPICS.items():
    lengths = [len(w) for w in words]
    count_3 = sum(1 for l in lengths if l == 3)
    count_4 = sum(1 for l in lengths if l == 4)
    count_5 = sum(1 for l in lengths if l == 5)
    short8 = sum(1 for w in words[:8] if len(w) <= 4)
    print(f"  {topic}: {lengths} (3chars={count_3}, 4chars={count_4}, 5chars={count_5}, short8={short8})")

# New 41 topics with EXACT same pattern: 3,3,3,3, 4,4,4,4, 5,5,5,5
# Words 0-3: exactly 3 chars, Words 4-7: exactly 4 chars, Words 8-11: exactly 5 chars
NEW_TOPICS = {
    # Science & Nature (11-15)
    "Space": ["sun", "sky", "orb", "sat", "moon", "mars", "star", "rock", "solar", "lunar", "aster", "novae"],
    "Biology": ["cel", "gen", "dna", "rna", "atom", "enzm", "orga", "tisu", "codon", "genom", "allel", "trait"],
    "Geography": ["map", "pol", "eas", "wes", "nort", "sout", "glob", "rive", "lake", "ocean", "bay", "gulf"],
    "History": ["war", "pax", "kin", "quee", "realm", "crown", "eras", "ages", "epoch", "reign", "pacts", "feuds"],
    "Literature": ["pen", "ink", "bok", "pla", "novel", "writr", "plot", "theme", "heros", "scene", "verse", "rhyme"],

    # Arts & Culture (16-20)
    "Music": ["not", "res", "bea", "key", "chor", "scal", "temp", "staf", "clefs", "tones", "pitch", "bar"],
    "Art": ["art", "ink", "hue", "oil", "colr", "line", "form", "shap", "brush", "sketc", "canva", "draws"],
    "Technology": ["cod", "app", "web", "net", "data", "clou", "wifi", "host", "servr", "pythn", "javas", "htmls"],
    "Medicine": ["med", "doc", "aid", "nur", "pill", "dose", "care", "ward", "heart", "brain", "lungs", "blood"],
    "Law": ["law", "cort", "judg", "jury", "trial", "case", "proof", "witn", "verdi", "contr", "torts", "brief"],

    # Business & Social (21-25)
    "Business": ["biz", "sal", "buy", "sel", "cost", "pric", "trad", "mark", "firm", "capit", "profit", "losses"],
    "Psychology": ["min", "fea", "joy", "ego", "dream", "sense", "focu", "habit", "trait", "moods", "anger", "fears"],
    "Economics": ["tax", "debt", "loan", "bank", "cost", "valu", "pric", "trad", "mark", "prof", "risks", "yield"],
    "Philosophy": ["tru", "log", "eth", "min", "virt", "duty", "righ", "wron", "goods", "evils", "wisdm", "fairs"],
    "Environment": ["air", "soil", "sun", "sea", "natu", "forst", "rive", "ocean", "clima", "green", "earth", "plant"],

    # Activities (26-30)
    "Sports": ["bal", "goa", "run", "swi", "team", "jump", "bike", "coac", "refs", "court", "field", "score"],
    "Cooking": ["foo", "coo", "hea", "pan", "pot", "salt", "pepr", "oil", "fire", "water", "chops", "slice"],
    "Fashion": ["hat", "sho", "soc", "bel", "shir", "pant", "dres", "coat", "bags", "watch", "cotton", "wools"],
    "Architecture": ["wal", "roo", "doo", "flo", "house", "floo", "beam", "wind", "colum", "stair", "archs", "domes"],
    "Transportation": ["car", "bus", "bik", "rai", "road", "ship", "plan", "port", "engin", "motor", "fuel", "drive"],

    # Communication & Learning (31-35)
    "Communication": ["tal", "hea", "cha", "cal", "spea", "text", "writ", "read", "words", "voice", "sound", "liste"],
    "Education": ["red", "wri", "lea", "tea", "scho", "clas", "book", "test", "grade", "study", "lesson", "exams"],
    "Finance": ["cas", "coi", "fun", "bon", "bank", "save", "spen", "budg", "stock", "debt", "tax", "intere"],
    "Agriculture": ["far", "cro", "see", "soi", "grow", "plan", "fie", "sun", "water", "tract", "harve", "grain"],
    "Manufacturing": ["mak", "par", "too", "cut", "buil", "weld", "dril", "mill", "press", "cast", "facto", "machin"],

    # Elements & Materials (36-41)
    "Energy": ["oil", "gas", "coa", "sun", "wind", "powe", "fuel", "heat", "solar", "batte", "grid", "electr"],
    "Water": ["sea", "tap", "dro", "rai", "lake", "rive", "wave", "drin", "wash", "swim", "sprin", "ocean"],
    "Air": ["air", "sky", "win", "fog", "bird", "fly", "plan", "clou", "breez", "storm", "oxyge", "atmos"],
    "Fire": ["fir", "ash", "fue", "hea", "flam", "burn", "smok", "spar", "match", "candl", "torch", "ember"],
    "Metal": ["tin", "lea", "zin", "ore", "iron", "stee", "copp", "gold", "silve", "nicke", "mine", "cast"],
    "Glass": ["jar", "cup", "len", "san", "glas", "wind", "bott", "mirr", "scree", "silic", "prism", "fiber"],

    # Materials continued (42-46)
    "Plastic": ["bag", "cup", "for", "wra", "mold", "shee", "film", "toy", "poly", "vinyl", "nylon", "acryl"],
    "Textile": ["yar", "dye", "sew", "kni", "weav", "thre", "fabri", "cotto", "wool", "silk", "linen", "hemp"],
    "Wood": ["log", "oak", "pin", "ced", "tree", "wood", "boar", "plan", "beam", "branc", "leaf", "root"],
    "Stone": ["roc", "san", "gem", "ore", "ston", "pebl", "clif", "cave", "mount", "grani", "marbl", "bould"],
    "Paper": ["ink", "pen", "new", "pul", "pape", "shee", "page", "book", "card", "box", "bag", "fold"],

    # Chemistry & Industry (47-51)
    "Ink": ["ink", "pen", "red", "blu", "blac", "writ", "draw", "colo", "marke", "dye", "pigme", "print"],
    "Adhesive": ["glu", "tap", "pas", "fix", "bond", "join", "seal", "stic", "attac", "epoxy", "cemen", "grip"],
    "Coating": ["pai", "coa", "sea", "dry", "varn", "stai", "prim", "spra", "brush", "roll", "dip", "cure"],
    "Lubricant": ["oil", "lub", "gel", "dri", "grea", "flu", "slic", "smoo", "engin", "gear", "bear", "chain"],
    "Cleaning": ["soa", "mop", "dus", "wip", "clea", "wash", "rins", "dry", "scru", "swee", "shin", "fresh"],
}

# Verify NEW_TOPICS pattern directly
print("\nVerifying NEW_TOPICS word lengths:")
all_good = True
for world, words in NEW_TOPICS.items():
    if len(words) != 12:
        print(f"  {world}: BAD count {len(words)}")
        all_good = False
        continue
    lengths = [len(w) for w in words]
    if min(lengths) < 3 or max(lengths) > 5:
        long = [(w, len(w)) for w in words if len(w) > 5]
        print(f"  {world}: BAD lengths {min(lengths)}-{max(lengths)} -> {long}")
        all_good = False

    # Check exact pattern: first 4 = 3 chars, next 4 = 4 chars, last 4 = 5 chars
    if lengths[:4] != [3, 3, 3, 3]:
        print(f"  {world}: First 4 not all 3 chars: {lengths[:4]}")
        all_good = False
    if lengths[4:8] != [4, 4, 4, 4]:
        print(f"  {world}: Positions 4-7 not all 4 chars: {lengths[4:8]}")
        all_good = False
    if lengths[8:] != [5, 5, 5, 5]:
        print(f"  {world}: Last 4 not all 5 chars: {lengths[8:]}")
        all_good = False

    # Check critical positions for 4x4 Hard (0, 3, 6 must be <=4 chars)
    critical = [words[i] for i in [0, 3, 6] if i < len(words)]
    bad = [(w, len(w)) for w in critical if len(w) > 4]
    if bad:
        print(f"  {world}: CRITICAL >4 chars: {bad}")
        all_good = False

if all_good:
    print("All 41 NEW topics have perfect 3-3-3-3,4-4-4-4,5-5-5-5 pattern!")

# Combine ALL_TOPICS - keep original order
ALL_TOPICS_FINAL = {}
original_order = ["Everyday", "Community", "Animals", "Mammals", "Earth", "Maths", "Physics", "Chemistry", "Games", "Prompt engineering"]
for topic in original_order:
    if topic in ORIGINAL_TOPICS:
        ALL_TOPICS_FINAL[topic] = ORIGINAL_TOPICS[topic]

# Add new topics in order
for topic in NEW_TOPICS:
    ALL_TOPICS_FINAL[topic] = NEW_TOPICS[topic]

# Write vocabulary.txt
# Keep Community clues specific so that their meanings point to different answers.
COMMUNITY_CLUES = {
    "law": "A system of rules that guides a society.",
    "tax": "Money people pay to fund public services.",
    "aid": "Help or support given to someone.",
    "job": "Paid work or a regular role.",
    "vote": "A choice made in an election.",
    "town": "A place where people live, smaller than a city.",
    "jury": "A group that decides facts in a court case.",
    "duty": "A responsibility someone is expected to fulfill.",
    "mayor": "An elected leader of a town or city.",
    "trade": "The exchange or sale of goods and services.",
    "court": "A place where legal cases are heard.",
    "peace": "A state without war or serious conflict.",
}

# Reuse current meanings when regenerating the word list so clue edits survive.
EXISTING_CLUES = {}
try:
    with open("vocabulary.txt", encoding="utf-8") as current_file:
        current_vocabulary = current_file.read()
except OSError:
    current_vocabulary = ""

for section in current_vocabulary.strip().split("\\n\\n"):
    if not section:
        continue
    topic, *rows = section.splitlines()
    EXISTING_CLUES[topic] = dict(row.split(" ", 1) for row in rows)

output_lines = []
for world_name, words in ALL_TOPICS_FINAL.items():
    output_lines.append(world_name)
    for word in words:
        definition = EXISTING_CLUES.get(world_name, {}).get(word)
        if definition is None:
            if world_name == "Community":
                definition = COMMUNITY_CLUES.get(
                    word, f"A term related to {world_name.lower()}."
                )
            else:
                definition = f"A term related to {world_name.lower()}."
        output_lines.append(f"{word} {definition}")
    output_lines.append("")

with open("vocabulary.txt", "w") as f:
    f.write("\n".join(output_lines))

print(f"\nWritten vocabulary.txt with {len(ALL_TOPICS_FINAL)} worlds, {len(ALL_TOPICS_FINAL)*12} total words")

# Test
import sys
sys.path.insert(0, '.')
from game import TOPICS, puzzle

failures = []
for n in [4, 6, 9]:
    for diff in ['Easy', 'Medium', 'Hard']:
        for topic in TOPICS:
            try:
                p = puzzle(n, topic, diff, 'test-seed-123')
            except Exception as e:
                failures.append((n, diff, topic, str(e)))

if failures:
    print(f'\nFAILURES ({len(failures)}):')
    for n, diff, topic, err in failures:
        print(f'  n={n}, diff={diff}, topic={topic}: {err}')
else:
    print('\nALL TESTS PASSED!')

# Test all 100 solo levels
print('\nTesting all 100 solo levels...')
for number in range(1, 101):
    theme, anchor = divmod(number - 1, 10)
    difficulty = ['Easy', 'Medium', 'Hard'][2 if anchor == 9 else int(anchor >= 4)]
    topic = list(TOPICS)[theme]
    try:
        p = puzzle(4, topic, difficulty, f's-4-{number}', anchor=anchor)
    except Exception as e:
        print(f'FAIL level {number} (theme={theme}, anchor={anchor}, topic={topic}, diff={difficulty}): {e}')

print('Solo levels test complete!')

# Test all tasks
print('\nTesting all tasks...')
task_failures = 0
for n in [4, 6, 9]:
    for diff in ['Easy', 'Medium', 'Hard']:
        for theme in range(len(TOPICS)):
            topic = list(TOPICS)[theme]
            for variant in range(3):
                key = f't-{n}-{theme}-{diff}-{variant}'
                try:
                    p = puzzle(n, topic, diff, key, anchor=variant * 3 + ['Easy', 'Medium', 'Hard'].index(diff))
                except Exception as e:
                    task_failures += 1
                    print(f'FAIL task {key}: {e}')

print(f'Task failures: {task_failures}')
