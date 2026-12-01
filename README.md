# Flash Assistant — AI Agents

**[Try the live demo](https://vlabarile3-sys.github.io/Flash-Assistant-AI-Agents/)**

A browser-only portfolio demo inspired by the original [Flash Assistant](https://github.com/vlabarile3-sys/Flash-Assistant). It shows how simulated AI agents could support a human quality-assurance workflow, while leaving the final decision to a human reviewer. This is a standalone mock, not a full Apps Script port or a live AI system.

The demo retains the original-style escalation wizard, unified queue, reference, human analysis thread and QA resolution interface. It also includes a guided practice case, a responsive mobile queue and the Jixy knowledge helper.

## Try it

Open `index.html` in a browser with the other files in the same folder. Choose a view:

- **Human Agent** creates escalations and adds independent analyses to open tickets.
- **QA** reviews the same queue, runs the simulated checks and records the final decision.

Both views share data only in the current browser tab. Switching views does not require a login and is not authorization. To try the QA workflow, switch to **QA**, choose **Review for QA** on an open ticket, then **Run 3 agents**:

1. **Human review agent** displays the human agents' verdicts and rationales, and highlights disagreement.
2. **Knowledge base agent** shows a relevant fictional article excerpt and its limitations.
3. **QA recommendation agent** compares those two findings and proposes a verdict, or asks for more evidence.

The timeline plays back these simulated checks in sequence. Findings, fictional sources and limitations remain visible; expand **View agent details** to inspect inputs and handoffs. Choose **Show all results** to skip the playback; reduced-motion settings show the results immediately. The queue shows open tickets first, includes a status guide and adapts to a compact ticket list on mobile.

The QA operator chooses and submits their own verdict and rationale; the agents never resolve a ticket. New tickets have no linked KB article and therefore require further verification. Existing resolved tickets retain their QA decision.

Newcomers can select **Try a guided QA case** to practise reading a fictional case, running the simulated checks and making a decision. Practice uses a separate copy of the example: submitting or exiting does not change the queue, and the exercise can be repeated. In any QA case, the question, response and human analyses appear alongside the checks. **Ask Jixy about verdicts** provides preset explanations within the QA dialog.

Open **Jixy Knowledge Bot** to try its fourth simulated agent: a local knowledge-search helper. Search by keyword, for example “glass bottles” or “booking”, or choose an example. Jixy shows matching fictional articles, excerpts, matched keywords and limitations. Its queue and verdict explanations are preset responses.

## Scope and privacy

All agents are **simulated with predefined examples and simple rules**, not real AI models. Jixy's search matches whole keywords in English or Italian; it is not semantic search and may miss relevant articles. The KB is fictional and local; it does not search or verify a live knowledge base. No information is sent to Google Sheets, Apps Script or a model service. Submissions and reviews exist only in the current browser session and are erased on reload. Do not enter real personal or confidential data.

The demo implements the core ticket and QA workflow, not every feature of the original application. The original source and its configuration remain in the original repository.

## Test

```sh
node --test agent.test.js
```

For a real implementation, connect authorized knowledge sources and models through a secure backend, explicitly control tool access, maintain an audit trail, and enforce human approval on the server before any external action.
