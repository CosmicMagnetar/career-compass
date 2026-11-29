"""Generate an explainable career exploration report from a student profile."""
import argparse
import json
import math
import re
from collections import Counter
from pathlib import Path

ROLES = {
    "Frontend developer": ("web interfaces interaction accessibility visual design user experience",
        {"html": 3, "css": 3, "javascript": 3, "git": 2, "testing": 2, "accessibility": 2}),
    "Data analyst": ("business questions insights reporting dashboards visualization metrics trends",
        {"sql": 3, "statistics": 2, "visualization": 3, "python": 2, "spreadsheets": 2}),
    "Machine learning engineer": ("prediction classification models training evaluation optimization",
        {"python": 3, "statistics": 3, "machine learning": 3, "testing": 2, "git": 2}),
    "Backend developer": ("servers reliable applications services architecture databases",
        {"python": 3, "sql": 3, "apis": 3, "testing": 2, "git": 2}),
    "Product designer": ("research interviews usability interfaces prototypes visual systems",
        {"user research": 3, "prototyping": 3, "accessibility": 2, "visual design": 3}),
}
PROJECTS = {
    "html": "Build a semantic portfolio page with a form and clear labels.",
    "css": "Make one interface work at 360, 768, and 1280 pixels.",
    "javascript": "Build an interactive tracker with filters and persistence.",
    "git": "Create a branch, review a diff, and merge a tested change.",
    "testing": "Write tests for a successful path and two edge cases.",
    "accessibility": "Audit keyboard navigation and fix three observable issues.",
    "sql": "Answer five questions with joins, aggregates, and a window function.",
    "statistics": "Estimate an interval and explain the assumptions in a short report.",
    "visualization": "Build a chart that answers a stated question and includes units.",
    "python": "Write a reusable script that parses, validates, and summarizes a CSV.",
    "spreadsheets": "Build a pivot table and reconcile the totals against the source.",
    "machine learning": "Train a baseline and report metrics on a held-out split.",
    "apis": "Implement a JSON endpoint with validation and an integration test.",
    "user research": "Write an interview guide and summarize three practice interviews.",
    "prototyping": "Create a clickable three-screen flow and run a usability walkthrough.",
    "visual design": "Create a small type and color system and apply it to two screens.",
}
ALIASES = {"js": "javascript", "ml": "machine learning", "api": "apis",
           "data viz": "visualization", "ux research": "user research"}
STOP = set("a an and at for i in is it of on the to with my want like".split())

def terms(text):
    words = [word for word in re.findall(r"[a-z]+", text.lower()) if word not in STOP]
    return Counter(words + [f"{x} {y}" for x, y in zip(words, words[1:])])

def matches(interests):
    """Fit inverse document frequencies on the local role catalogue."""
    corpus = {role: terms(f"{role} {summary} {' '.join(required)}")
              for role, (summary, required) in ROLES.items()}
    weights = {word: math.log((1 + len(corpus)) / (1 + sum(word in item for item in corpus.values()))) + 1
               for word in set().union(*corpus.values())}
    def vector(counts):
        return {word: (1 + math.log(count)) * weights[word] for word, count in counts.items() if word in weights}
    query = vector(terms(interests))
    query_norm = math.sqrt(sum(v * v for v in query.values()))
    return {
        role: (sum(query.get(word, 0) * value for word, value in document.items()) /
               (query_norm * math.sqrt(sum(v * v for v in document.values())))) if query_norm else 0
        for role, counts in corpus.items() for document in [vector(counts)]
    }

def recommend(profile):
    interests = profile.get("interests", "")
    raw_skills = profile.get("skills", {})
    hours = profile.get("hours_per_week", 5)
    if not isinstance(raw_skills, dict) or not isinstance(interests, str):
        raise ValueError("Provide interests as text and skills as an object of skill-to-level mappings.")
    if type(hours) is not int or not 1 <= hours <= 40:
        raise ValueError("Weekly study hours must be an integer from 1 through 40.")
    skills = {}
    for name, level in raw_skills.items():
        if type(level) is not int or not 0 <= level <= 3:
            raise ValueError(f"Skill level for {name} must be an integer from 0 through 3.")
        key = name.strip().lower()
        key = ALIASES.get(key, key)
        skills[key] = max(level, skills.get(key, 0))
    if not interests.strip() and not any(skills.values()):
        raise ValueError("Add at least one interest or practised skill.")
    relevance = matches(interests)
    results = []
    for role, (_, requirements) in ROLES.items():
        readiness = sum(min(skills.get(skill, 0), required) for skill, required in requirements.items()) / sum(requirements.values())
        gaps = sorted(((skill, expected - skills.get(skill, 0)) for skill, expected in requirements.items()
                       if skills.get(skill, 0) < expected), key=lambda gap: (-gap[1], gap[0]))
        cumulative = 0
        roadmap = []
        for skill, gap in gaps:
            budget = gap * 3
            roadmap.append({"skill": skill, "gap_levels": gap, "hours": budget,
                            "weeks": [1 + cumulative // hours, math.ceil((cumulative + budget) / hours)],
                            "practice": PROJECTS[skill]})
            cumulative += budget
        results.append({"role": role, "ranking_score": round(.65 * readiness + .35 * relevance[role], 4),
                        "skill_coverage": round(readiness, 4), "interest_similarity": round(relevance[role], 4),
                        "matched_skills": sorted(skill for skill in requirements if skills.get(skill, 0)),
                        "roadmap": roadmap})
    return sorted(results, key=lambda result: (-result["ranking_score"], result["role"]))

def report(results):
    lines = ["# Your career exploration report", "", "Role scores combine skill coverage and interest similarity."]
    for result in results[:3]:
        lines.extend(["", f"## {result['role']}",
                      f"Skill coverage {result['skill_coverage']:.0%} · Interest similarity {result['interest_similarity']:.0%}",
                      "Relevant skills: " + (", ".join(result["matched_skills"]) or "None listed"), ""])
        for item in result["roadmap"]:
            start, end = item["weeks"]
            span = f"week {start}" if start == end else f"weeks {start}–{end}"
            lines.append(f"- **{item['skill']}** · {span} · {item['hours']} hours. {item['practice']}")
        if not result["roadmap"]:
            lines.append("You meet the current skill targets for this role.")
    return "\n".join(lines) + "\n"

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    parser.add_argument("--json", action="store_true", help="Return every role and its machine-readable roadmap.")
    args = parser.parse_args()
    try:
        result = recommend(json.loads(args.profile.read_text(encoding="utf-8")))
    except (ValueError, OSError, AttributeError) as exc:
        parser.error(str(exc))
    print(json.dumps(result, indent=2) if args.json else report(result))
