# BriefReady (Team Sparrow)
Paste one client request; get each point marked Confirmed, Unclear or Missing, an editable brief, a checklist and prioritised questions.

## Run (Python 3.10+, Node 18+)
    pip install -r backend/requirements.txt
    cd frontend && npm install && npm run build && cd ..
    cd backend && uvicorn main:app --port 8000     # open http://localhost:8000
For frontend development, also run `npm run dev` in `frontend/`.

## Deploy (one service, not yet done)
On a host that has both Python and Node, use the two install/build commands above as the build step, then start with
`cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`. Use HTTPS.

## Architecture
React + Vite page -> `POST /api/analyse` (FastAPI, 5,000 characters max) -> `analyzer.py` (rules).
The response holds items (category, status, evidence offsets, question, priority), questions and unclassified sentences.
The brief and checklist are built in the browser from confirmed items only.

## Rules
- Confirmed: a known pattern is stated without a hedge.
- Unclear: hedged wording, vague words, relative dates, or content with no named owner.
- Missing: no pattern matched for that field.

## Test evidence
- `cd backend && python -m pytest`: 6 passed (classification, exclusions, evidence offsets, API limits).
- `python e2e_test.py` with the server running (needs Playwright and Chromium): passed at 390px width. Covers empty input,
  sample analysis, editing and copying the brief, copying questions, changed input and an unreachable server.

## Privacy and accessibility
No storage and no logging of request text by the app; check the host's own logging. No external model or API.
Status is shown by symbol and word as well as colour. Screen reader and keyboard-only passes are still to be done.

## Limitations
- English only, with a fixed vocabulary. "Missing" means not detected, so read the original and the unclassified list.
- Negation, sarcasm, contradictions and long compound sentences can be misread. Always review before sending.
- A request that gives two different values for a field is not flagged as a conflict.
- The optional language-model endpoint from the plan is not included; this is the rule-based baseline.
- Editing the brief does not change the review labels. Reloading the page clears everything.
- No user testing has been done yet.

## Roadmap
Templates, PDF/document export, saved briefs with user-controlled deletion, team review, optional integrations.

## Disclosure
Libraries: React, Vite, FastAPI, Pydantic, Uvicorn, pytest, Playwright. Code, tests and this README were drafted with AI assistance (Claude).
Team members should record their own actual contributions.

## User feedback (fill in after testing)
Ask 3–5 people to: find the confirmed details, name the open decisions, edit and copy the brief. Record where they needed help.
