"""Score distinct spellings independently of their paths."""


def score_words(matches):
    """Return ranked (word, score) pairs, the total and all longest words."""
    ranked = [(word, len(word)) for word in matches]
    # A negative score puts longer words first. The spelling breaks ties.
    ranked.sort(key=lambda pair: (-pair[1], pair[0]))
    if not ranked:
        return [], 0, []

    total = sum(score for word, score in ranked)
    highest = ranked[0][1]
    longest = [word for word, score in ranked if score == highest]
    return ranked, total, longest
