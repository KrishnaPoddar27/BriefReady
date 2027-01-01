"""Conservative rule-based analysis. Nothing is reported unless it matches the request text."""
import re

FIELDS = {  # category: (pattern, question if absent, priority)
    "Deliverable": (r"\b(?:(?:\d+|one|two|three|four|five|six)[- ]pages?(?: (?:web)?site)?|landing page|web ?site|web ?app|mobile app|app|dashboard|logo|poster|brochure|portfolio|online store)\b",
                    "What exactly should we deliver (for example a website, app or design)?", 1),
    "Feature": (r"\b(?:contact form|log ?in|sign ?up|payments?(?: gateway)?|blog|(?:photo )?gallery|search|booking(?: system| form)?|shopping cart|admin panel|chat(?:bot)?|newsletter|whatsapp button)\b",
                "Which features must it have?", 1),
    "Deadline": (r"\b(?:(?:by|before|due(?: on)?) )?(?:\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?|(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?|\d{1,2}/\d{1,2}(?:/\d{2,4})?)\b|\b(?:in|within) \d+ (?:days?|weeks?|months?)\b|\b(?:by |next |this )(?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)\b|\btomorrow\b",
                 "What is the exact delivery date?", 1),
    "Budget": (r"(?:₹|\$|\brs\.? ?|\binr ?|\busd ?)\d[\d,]*(?:\.\d+)?k?\b|\bbudget (?:is |of )?\d[\d,]*k?\b",
               "What is the budget?", 2),
    "Content": (r"\b(?:(?:we|i)(?: will|'ll)? (?:provide|send|share|give|write)|you (?:write|create|provide))\b[^,.;!?\n]*|\b(?:content|text|photos|images|copy)\b",
                "Who provides the text and images, and by when?", 2),
    "Acceptance criteria": (r"\b(?:done when|complete when|must (?:load|work|pass|support)|acceptance criteria)\b[^.;!?\n]*",
                            "How will you decide the work is complete?", 2),
}
VAGUE = {
    "modern": "Can you share two or three examples of the look you mean?",
    "simple": "What should be left out to keep it simple?",
    "clean": "Can you show an example of a design you consider clean?",
    "professional": "What would make it feel professional to you?",
    "nice|good|beautiful|attractive": "What would you compare it with to judge the design?",
    "user[- ]friendly|easy to use": "Who will use it, and which task must be easiest?",
    "fast|quickly|quick|asap|soon|urgent(?:ly)?": "What date or measurable speed do you need?",
    "cheap|affordable": "What is the most you want to spend?",
    "some|a few|several|etc|and so on|stuff": "Can you list every item you expect?",
}
HEDGE = r"\b(?:maybe|might|may be|possibly|perhaps|if possible|not sure|or|could|later|around|roughly|about \d)\b"
NEGATION = r"\b(?:no|without|skip|(?:do not|don't|dont) (?:need|want)|not need(?:ed)?)\b(?: \w+){0,2} ?$"
RELATIVE = r"next|this|tomorrow|day|week|month|^in |within"


def clauses(text):
    for m in re.finditer(r"(?:[^.!?;\n]|\.(?=\d))+", text):
        start = m.start()
        for cut in re.finditer(r"\bbut\b", m.group(), re.I):
            yield start, text[start:m.start() + cut.start()]
            start = m.start() + cut.end()
        yield start, text[start:m.end()]


def analyse(text):
    items, unmatched = [], []

    def add(category, status, label, note, start=None, end=None, question=None, priority=3):
        items.append({"id": len(items) + 1, "category": category, "status": status, "label": label,
                      "note": note, "start": start, "end": end, "question": question, "priority": priority})

    for base, clause in clauses(text):
        before = len(items)
        low = clause.lower().replace("’", "'")
        hedged = re.search(HEDGE, low)
        for category, (pattern, _, priority) in FIELDS.items():
            for m in re.finditer(pattern, low):
                label = clause[m.start():m.end()].strip()
                span = (base + m.start(), base + m.end())
                q = None
                if hedged:
                    status, note = "unclear", f"Hedged by “{hedged.group()}”"
                    q = f"Please confirm: is “{label}” required, and what exactly do you mean?"
                elif category in ("Feature", "Deliverable") and re.search(NEGATION, low[:m.start()]):
                    add("Out of scope", "confirmed", label, "Explicitly excluded", *span)
                    continue
                elif category == "Deadline" and re.search(RELATIVE, m.group()):
                    status, note = "unclear", "Relative date"
                    q = f"Which calendar date do you mean by “{label}”?"
                elif category == "Content" and label.lower() in ("content", "text", "photos", "images", "copy"):
                    status, note = "unclear", "Mentioned, but responsibility is not stated"
                    q = f"Who is responsible for the {label.lower()}?"
                else:
                    status, note = "confirmed", "Stated in the request"
                add(category, status, label, note, *span, q, priority)
        for words, question in VAGUE.items():
            for m in re.finditer(rf"\b(?:{words})(?!\w)", low):
                add("Vague wording", "unclear", clause[m.start():m.end()], "Can mean more than one thing",
                    base + m.start(), base + m.end(), question, 2)
        if len(items) == before and clause.strip(" ,-"):
            unmatched.append(clause.strip())

    for category, (_, question, priority) in FIELDS.items():
        if not any(i["category"] == category for i in items):
            add(category, "missing", category, "Not detected in the request", question=question, priority=priority)

    questions, seen = [], set()
    for i in sorted(items, key=lambda i: i["priority"]):
        if i["question"] and i["question"] not in seen:
            seen.add(i["question"])
            questions.append({"priority": i["priority"], "text": i["question"]})
    return {"items": items, "questions": questions, "unmatched": unmatched}
