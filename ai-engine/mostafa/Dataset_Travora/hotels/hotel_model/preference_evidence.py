"""Conservative phrase evidence for common English hotel preferences."""

import re


PREFERENCE_PATTERNS = {
    "quiet": r"\b(?:quiet|peaceful|soundproof(?:ed|ing)?)\b",
    "sea view": r"\b(?:sea|ocean)[ -]?views?\b|\bviews? (?:of |over |of the |over the )?(?:sea|ocean)\b",
    "Nile view": r"\bnile views?\b|\bviews? (?:of |over |of the |over the )?(?:river )?nile\b",
    "pyramids view": r"\bpyramids? views?\b|\bviews? (?:of |over |of the |over the )?(?:giza )?pyramids?\b",
    "garden": r"\bgardens?\b",
}


def requested_preferences(query):
    """Recognize positive phrases while leaving other queries to TF-IDF."""
    preferences = []
    for name, pattern in PREFERENCE_PATTERNS.items():
        for match in re.finditer(pattern, query, flags=re.I):
            prefix = query[max(0, match.start() - 30):match.start()]
            if not re.search(r"\b(?:no|not|without|avoid)\s+(?:a\s+|any\s+)?$", prefix, re.I):
                preferences.append(name)
                break
    return preferences


def preference_evidence(title, description, preferences):
    """Return average support, contradiction share and explanatory text.

    Description evidence receives 1, a name-only claim receives 0.35,
    partial room coverage receives at most 0.5, and absent evidence receives 0.
    """
    title = title if isinstance(title, str) else ""
    description = description if isinstance(description, str) else ""
    body = re.sub(re.escape(title), "", description, flags=re.I) if title else description
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", body) if s.strip()]
    scores, contradictions, notes = [], [], []
    for preference in preferences:
        pattern = PREFERENCE_PATTERNS[preference]
        positive = [s for s in sentences if re.search(pattern, s, re.I)]
        # A river-view statement supports a Nile-view property-name claim.
        if preference == "Nile view" and re.search(pattern, title, re.I):
            positive += [s for s in sentences if re.search(r"\briver views?\b", s, re.I)]
        negative_pattern = r"\b(?:no|not|without)\s+(?:a\s+|any\s+)?(?:" + pattern + r")"
        if preference.endswith("view"):
            negative_pattern += r"|\b(?:no|without)\s+(?:a\s+|any\s+)?views?\b"
        if preference == "quiet":
            negative_pattern += r"|(?<!not )\bnoisy\b"
        negatives = [s for s in [title] + sentences if re.search(negative_pattern, s, re.I)]
        broad_negatives = [s for s in negatives if not re.search(
            r"\b(?:some|certain|selected|not all)\b", s, re.I)]
        positive = [s for s in positive if s not in negatives]
        if broad_negatives:
            scores.append(0.0)
            contradictions.append(1.0)
            notes.append(f"{preference}: conflicting claim — {broad_negatives[0][:220]}")
            continue
        score = 0.0
        evidence = "No explicit supporting statement in the stored description."
        if positive:
            score = 1.0
            evidence = positive[0][:220]
            if all(re.search(r"\b(?:some|certain|selected)\b", s, re.I) for s in positive):
                score = 0.5
            if preference == "quiet" and all(
                re.search(r"quiet street views?", s, re.I) for s in positive):
                score = 0.35
        elif re.search(pattern, title, re.I):
            score = 0.35
            evidence = "Property name claim: " + title[:180]
        if negatives:
            score = min(score, 0.5)
        scores.append(score)
        contradictions.append(0.0)
        notes.append(f"{preference}: {evidence}")
    return (
        sum(scores) / len(scores) if scores else 0.0,
        sum(contradictions) / len(contradictions) if contradictions else 0.0,
        "\n".join(notes),
    )
