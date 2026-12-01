(function () {
  "use strict";

  const tickets = [
    {
      id: "SAMPLE-1042", time: "10 min ago", status: "resolved", kbId: "bottles",
      question: "Can I bring a reusable bottle into the gallery, and can I refill it there?",
      answer: "All reusable bottles are allowed, including glass. You can refill your bottle at the gallery water station.",
      reviews: [
        { name: "Anna", verdict: "Needs context", comment: "The visitor rules do not support the claim that glass bottles are allowed." },
        { name: "Marco", verdict: "Accurate", comment: "The refill-station detail is useful. Verify the statement about glass." },
        { name: "Sara", verdict: "Needs context", comment: "Plastic and metal bottles are allowed, but glass is not." }
      ],
      qa: { verdict: "Needs context", note: "Keep the refill detail, but correct the claim that glass bottles are allowed." }
    },
    {
      id: "SAMPLE-1043", time: "15 min ago", status: "pending", kbId: "pass",
      question: "I completed online registration. What should I bring to collect my visitor pass?",
      answer: "Bring your confirmation email to the service desk to collect your visitor pass.",
      reviews: [
        { name: "Luca", verdict: "Accurate", comment: "The instructions are clear, but another requirement may be missing." },
        { name: "Elena", verdict: "Needs context", comment: "Confirm whether anything else is required besides the email." }
      ], qa: null
    },
    {
      id: "SAMPLE-1044", time: "25 min ago", status: "pending", kbId: "notifications",
      question: "How do I update my demo workspace notification preference?",
      answer: "Open Settings, choose Notifications, and save your preferred demo alert option.",
      reviews: [{ name: "Ines", verdict: "Accurate", comment: "The steps match the fictional setup guide." }], qa: null
    },
    {
      id: "SAMPLE-1045", time: "Overdue", status: "expired", kbId: "booking",
      question: "Can I change my sample appointment time when I arrive?",
      answer: "Yes, the appointment can always be changed at the welcome desk.",
      reviews: [{ name: "Maya", verdict: "Needs context", comment: "Changes depend on availability; the answer sounds unconditional." }], qa: null
    }
  ];

  const $ = id => document.getElementById(id);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const statusText = ticket => ticket.status === "resolved" ? "RESOLVED" : ticket.status === "expired" ? "EXPIRED · OPEN" : "PENDING QA";
  const practiceExample = {
    ...tickets[1],
    reviews: tickets[1].reviews.map(review => ({ ...review }))
  };
  let selectedTicket = null;
  let currentStep = 1;
  let agentSequence = null;
  let guidedPractice = false;
  let currentView = "agent";

  function setView(view) {
    currentView = view;
    const isQa = view === "qa";
    $("agent-entry").hidden = isQa;
    $("practice-intro").hidden = !isQa;
    $("practice-status").hidden = !isQa;
    $("queue-role").textContent = `${isQa ? "QA" : "HUMAN AGENT"} VIEW · SAMPLE DATA`;
    $("view-description").textContent = isQa
      ? "QA: review human analyses and simulated agent findings, then make the final decision. This is a demo view, not a login."
      : "Human Agent: create an escalation or add an independent analysis. This is a demo view, not a login.";
    document.querySelectorAll("[data-view]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
    renderQueue();
  }

  function renderQueue() {
    const query = $("search").value.trim().toLowerCase();
    const visible = tickets.filter(ticket => ticket.id.toLowerCase().includes(query))
      .sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved"));
    const open = visible.filter(ticket => ticket.status !== "resolved").length;
    $("queue-overview").textContent = `${open} awaiting QA · ${visible.length - open} resolved${query ? " in search results" : ""}`;
    $("empty-state").hidden = visible.length > 0;
    const actions = ticket => ticket.status !== "resolved"
      ? currentView === "qa"
        ? `<button class="btn-resolve" type="button" data-action="qa" data-id="${escapeHtml(ticket.id)}">Review for QA</button>`
        : `<button class="btn-add-analysis" type="button" data-action="review" data-id="${escapeHtml(ticket.id)}">Add analysis</button>`
      : "<span>Decision recorded</span>";
    const reference = ticket => `<button class="btn-view-thread" type="button" data-action="reference" data-id="${escapeHtml(ticket.id)}">Reference</button>`;
    const thread = ticket => `<button class="btn-view-thread" type="button" data-action="thread" data-id="${escapeHtml(ticket.id)}">View thread (${ticket.reviews.length})</button>`;
    $("queue-body").innerHTML = visible.map(ticket => `
      <tr>
        <td>${escapeHtml(ticket.time)}</td>
        <td><span class="queue-status ${escapeHtml(ticket.status)}">${statusText(ticket)}</span></td>
        <td>SAMPLE</td>
        <td><strong class="queue-job">${escapeHtml(ticket.id)}</strong><br>${reference(ticket)}</td>
        <td>${thread(ticket)}</td>
        <td>${ticket.qa ? escapeHtml(ticket.qa.verdict) : "—"}</td>
        <td>${ticket.qa ? escapeHtml(ticket.qa.note) : "Awaiting QA"}</td>
        <td><div class="queue-actions">${actions(ticket)}</div></td>
      </tr>`).join("");
    $("queue-mobile").innerHTML = visible.map(ticket => `
      <li class="queue-mobile-item">
        <div class="queue-mobile-header"><strong class="queue-job">${escapeHtml(ticket.id)}</strong><span class="queue-status ${escapeHtml(ticket.status)}">${statusText(ticket)}</span></div>
        <p class="queue-mobile-meta">${escapeHtml(ticket.time)} · SAMPLE</p>
        ${ticket.qa ? `<p class="queue-mobile-decision"><strong>QA decision:</strong> ${escapeHtml(ticket.qa.verdict)}<br>${escapeHtml(ticket.qa.note)}</p>` : ""}
        <div class="queue-mobile-links">${reference(ticket)}${thread(ticket)}</div>
        <div class="queue-actions">${actions(ticket)}</div>
      </li>`).join("");
  }

  function setStep(step) {
    currentStep = step;
    for (let i = 1; i <= 3; i++) {
      $(`step-${i}`).classList.toggle("active", i === step);
      $(`indicator-${i}`).classList.toggle("active", i === step);
      $(`indicator-${i}`).classList.toggle("completed", i < step);
    }
  }

  function setFieldError(field, message) {
    $(`${field.id}-error`).textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function showGuideStep(step) {
    const instructions = {
      1: "Step 1 of 3: Read the question, response and human analyses below. Notice where the reviewers disagree.",
      2: "Step 2 of 3: Run the three simulated agents. Review their findings and limitations; you can choose Show all results to skip playback.",
      3: "Step 3 of 3: Compare the evidence, choose your own verdict and explain it. Submit a practice decision; the queue will not change."
    };
    $("guide-instruction").textContent = instructions[step];
    $("guide-next").hidden = step !== 1;
    $("guide-agent-hint").hidden = step !== 2;
    $("guide-decision-hint").hidden = step !== 3;
  }

  function openQa(ticket, practice) {
    stopAgentSequence();
    selectedTicket = ticket;
    guidedPractice = practice;
    $("qa-form").reset();
    $("qa-note").setCustomValidity("");
    $("qa-job").textContent = ticket.id;
    $("qa-context-content").innerHTML = `<p><strong>User question:</strong> ${escapeHtml(ticket.question)}</p><p><strong>Model response:</strong> ${escapeHtml(ticket.answer)}</p><p><strong>Human analyses:</strong></p>${ticket.reviews.length ? `<ul>${ticket.reviews.map(review => `<li><strong>${escapeHtml(review.name)} · ${escapeHtml(review.verdict)}:</strong> ${escapeHtml(review.comment)}</li>`).join("")}</ul>` : "<p>No human analyses yet.</p>"}`;
    $("guide-panel").hidden = !practice;
    if (practice) showGuideStep(1);
    else {
      $("guide-agent-hint").hidden = true;
      $("guide-decision-hint").hidden = true;
    }
    $("submit-qa").textContent = practice ? "Submit practice decision" : "Submit QA decision";
    $("qa-save-description").textContent = practice
      ? "The agents do not decide. This practice decision will not be saved to the queue."
      : "The agents do not make or submit this decision. The result is stored in this session only.";
    $("qa-help").open = false;
    $("qa-jixy-answer").textContent = "";
    $("run-agents").textContent = "Run 3 agents";
    $("agent-progress").textContent = "";
    $("agent-results").innerHTML = '<p class="agent-placeholder">Run the agents to compare human reviews with the fictional knowledge base.</p>';
    $("qa-dialog").showModal();
  }

  function renderAgents(result, completed) {
    const { human, knowledge, recommendation } = result;
    const expanded = new Set(Array.from($("agent-results").querySelectorAll(".agent-details[open]"), details => details.dataset.stage));
    const focusedStage = document.activeElement.matches(".agent-details summary")
      ? document.activeElement.parentElement.dataset.stage : null;
    const stages = [
      { title: "1. Human review agent", activity: "Comparing human verdicts and rationales.",
        summary: `<p>${escapeHtml(human.summary)}</p><p class="agent-limit">This check flags short or missing rationales; it does not judge correctness.</p>`,
        details: `
        <p><strong>Input:</strong> Human agents' verdicts and rationales for this ticket.</p>
        ${human.reviews.length ? `<ul>${human.reviews.map(review => `<li><strong>${escapeHtml(review.name)} · ${escapeHtml(review.verdict)}:</strong> ${escapeHtml(review.comment)} <span class="agent-limit">(${escapeHtml(review.check)})</span></li>`).join("")}</ul>` : ""}
        <p class="agent-handoff">Handoff: review findings are available to the QA recommendation agent.</p>` },
      { title: "2. Knowledge base agent", activity: "Checking the linked fictional article.",
        summary: `${knowledge.found ? `<p><strong>Fictional source:</strong> ${escapeHtml(knowledge.title)}</p><p><strong>Excerpt:</strong> “${escapeHtml(knowledge.excerpt)}”</p><p><strong>Example assessment:</strong> ${escapeHtml(knowledge.verdict)}</p>` : `<p>${escapeHtml(knowledge.summary)}</p>`}<p class="agent-limit"><strong>Limit:</strong> ${escapeHtml(knowledge.limitation)}</p>`,
        details: `<p><strong>Input:</strong> The ticket's linked fictional knowledge-base article.</p>
        ${knowledge.found ? `<p>${escapeHtml(knowledge.explanation)}</p>` : ""}
        <p class="agent-handoff">Handoff: KB findings and limitations are available to the QA recommendation agent.</p>` },
      { title: "3. QA recommendation agent", activity: "Combining both simulated findings.",
        summary: `${recommendation.verdict ? `<p><strong>Suggested verdict:</strong> ${escapeHtml(recommendation.verdict)}</p>` : ""}<p>${escapeHtml(recommendation.reasoning)}</p>`,
        details: `<p><strong>Input:</strong> Human review findings and the KB check above.</p>
        <p class="agent-handoff">Handoff: human QA reviews the evidence and makes the final decision.</p>` }
    ];
    $("agent-results").innerHTML = stages.map((stage, index) => {
      const state = index < completed ? "complete" : index === completed ? "active" : "waiting";
      const label = state === "complete" ? "Completed" : state === "active" ? "In progress" : "Waiting";
      return `<section class="agent-result" data-state="${state}">
        <div class="agent-result-heading"><h4>${stage.title}</h4><span class="agent-state">${label}</span></div>
        ${state === "complete" ? `${stage.summary}<details class="agent-details" data-stage="${index}"${expanded.has(String(index)) ? " open" : ""}><summary>View agent details</summary><div>${stage.details}</div></details>` : state === "active" ? `<p class="agent-limit">${stage.activity}</p>` : ""}
      </section>`;
    }).join("");
    if (focusedStage !== null) {
      const summary = $("agent-results").querySelector(`.agent-details[data-stage="${focusedStage}"] summary`);
      if (summary) summary.focus({ preventScroll: true });
    }
    $("agent-progress").textContent = completed === stages.length
      ? "Simulation complete. Human QA can review the findings."
      : `Simulated playback: ${completed} of ${stages.length} checks complete.`;
  }

  function stopAgentSequence() {
    if (agentSequence) clearTimeout(agentSequence.timer);
    agentSequence = null;
    $("run-agents").disabled = false;
    $("skip-agents").hidden = true;
  }

  function finishAgentSequence() {
    if (!agentSequence) return;
    const result = agentSequence.result;
    const restoreFocus = document.activeElement === $("skip-agents");
    stopAgentSequence();
    renderAgents(result, 3);
    $("run-agents").textContent = "Run again";
    if (guidedPractice) showGuideStep(3);
    if (restoreFocus) $("run-agents").focus();
  }

  function runAgentSequence(ticket) {
    stopAgentSequence();
    agentSequence = { result: DemoAgent.analyze(ticket), completed: 0, timer: null };
    $("run-agents").disabled = true;
    $("skip-agents").hidden = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishAgentSequence();
      return;
    }
    renderAgents(agentSequence.result, agentSequence.completed);
    const advance = () => {
      if (!agentSequence) return;
      agentSequence.completed++;
      if (agentSequence.completed === 3) { finishAgentSequence(); return; }
      renderAgents(agentSequence.result, agentSequence.completed);
      agentSequence.timer = setTimeout(advance, 700);
    };
    agentSequence.timer = setTimeout(advance, 700);
  }

  document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
  $("next-1").addEventListener("click", () => {
    const id = $("job-id").value.trim();
    if (!id) { setFieldError($("job-id"), "Enter a Job ID to continue."); $("job-id").focus(); return; }
    if (tickets.some(ticket => ticket.id.toLowerCase() === id.toLowerCase())) {
      setFieldError($("job-id"), "This Job ID already exists. Enter a different ID."); $("job-id").focus(); return;
    }
    setFieldError($("job-id"), "");
    setStep(2);
  });
  ["job-id", "initial-verdict", "initial-note"].forEach(id => {
    $(id).addEventListener(id === "initial-verdict" ? "change" : "input", () => setFieldError($(id), ""));
  });
  document.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => setStep(Number(button.dataset.step))));
  $("entry-form").addEventListener("submit", event => {
    event.preventDefault();
    if (currentStep !== 3) return;
    const verdict = $("initial-verdict").value;
    const comment = $("initial-note").value.trim();
    setFieldError($("initial-verdict"), verdict ? "" : "Choose your initial assessment.");
    setFieldError($("initial-note"), comment.length >= 15 ? "" : "Enter a rationale of at least 15 characters.");
    if (!verdict || comment.length < 15) { $(!verdict ? "initial-verdict" : "initial-note").focus(); return; }
    const id = $("job-id").value.trim();
    if (!id || tickets.some(ticket => ticket.id.toLowerCase() === id.toLowerCase())) {
      setStep(1); setFieldError($("job-id"), "Enter a unique Job ID."); $("job-id").focus(); return;
    }
    tickets.unshift({
      id, time: "Just now", status: "pending", kbId: null,
      question: $("query").value.trim() || "No query provided.",
      answer: $("response").value.trim() || "No response provided.",
      reviews: [{ name: "You", verdict, comment }], qa: null
    });
    event.currentTarget.reset();
    $("search").value = "";
    setStep(1);
    renderQueue();
    $("queue-feedback").textContent = `${id} was added to the queue and is awaiting QA. Switch to the QA view to review it.`;
  });
  $("search").addEventListener("input", renderQueue);
  $("theme-toggle").addEventListener("click", () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => $(button.dataset.close).close()));
  $("queue-list").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    selectedTicket = tickets.find(ticket => ticket.id === button.dataset.id);
    if (!selectedTicket) return;
    if (button.dataset.action === "reference") {
      $("reference-content").innerHTML = `<div class="reference-block"><h3>Job ID</h3><p>${escapeHtml(selectedTicket.id)}</p></div><div class="reference-block"><h3>User Query</h3><p>${escapeHtml(selectedTicket.question)}</p></div><div class="reference-block"><h3>Model Response</h3><p>${escapeHtml(selectedTicket.answer)}</p></div>`;
      $("reference-dialog").showModal();
    } else if (button.dataset.action === "thread") {
      $("thread-content").innerHTML = selectedTicket.reviews.map(review => `<div class="thread-item"><h3>${escapeHtml(review.name)} · ${escapeHtml(review.verdict)}</h3><p>${escapeHtml(review.comment)}</p></div>`).join("") + (selectedTicket.qa ? `<div class="thread-item"><h3>Human QA · ${escapeHtml(selectedTicket.qa.verdict)}</h3><p>${escapeHtml(selectedTicket.qa.note)}</p></div>` : '<p class="dialog-description">No QA decision yet.</p>');
      $("thread-dialog").showModal();
    } else if (button.dataset.action === "review") {
      $("review-form").reset();
      $("review-job").textContent = selectedTicket.id;
      $("review-dialog").showModal();
    } else if (button.dataset.action === "qa") {
      openQa(selectedTicket, false);
    }
  });
  $("start-guide").addEventListener("click", () => {
    $("practice-status").textContent = "";
    openQa({ ...practiceExample, reviews: practiceExample.reviews.map(review => ({ ...review })), qa: null }, true);
  });
  $("guide-next").addEventListener("click", () => {
    showGuideStep(2);
    $("run-agents").focus();
  });
  $("guide-exit").addEventListener("click", () => $("qa-dialog").close());
  $("review-form").addEventListener("submit", event => {
    event.preventDefault();
    const comment = $("review-note").value.trim();
    if (comment.length < 15) { $("review-note").setCustomValidity("Enter at least 15 characters."); $("review-note").reportValidity(); return; }
    selectedTicket.reviews.push({ name: "You", verdict: $("review-verdict").value, comment });
    const id = selectedTicket.id;
    $("review-dialog").close();
    renderQueue();
    $("queue-feedback").textContent = `Your analysis was added to ${id}. QA can review it in the thread.`;
  });
  $("review-note").addEventListener("input", event => event.currentTarget.setCustomValidity(""));
  $("run-agents").addEventListener("click", () => runAgentSequence(selectedTicket));
  $("skip-agents").addEventListener("click", finishAgentSequence);
  $("qa-dialog").addEventListener("cancel", stopAgentSequence);
  $("qa-dialog").addEventListener("close", () => {
    if (!$("qa-dialog").open) stopAgentSequence();
  });
  $("qa-form").addEventListener("submit", event => {
    event.preventDefault();
    const note = $("qa-note").value.trim();
    if (!note) { $("qa-note").setCustomValidity("Enter a QA rationale."); $("qa-note").reportValidity(); return; }
    const id = selectedTicket.id;
    const practice = guidedPractice;
    if (!practice) {
      selectedTicket.qa = { verdict: $("qa-verdict").value, note };
      selectedTicket.status = "resolved";
    }
    $("qa-dialog").close();
    renderQueue();
    if (practice) $("practice-status").textContent = "Practice decision submitted. The queue was not changed; you can try the guided case again.";
    else $("queue-feedback").textContent = `QA decision recorded for ${id}. Open the thread to review it.`;
  });
  $("qa-note").addEventListener("input", event => event.currentTarget.setCustomValidity(""));
  $("ai-toggle-btn").addEventListener("click", event => {
    const chat = $("jixy-chat");
    chat.hidden = !chat.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!chat.hidden));
    event.currentTarget.setAttribute("aria-label", chat.hidden ? "Open Jixy help" : "Close Jixy help");
    if (!chat.hidden) $("jixy-input").focus();
  });
  function answerJixy(question) {
    const documents = DemoAgent.searchKnowledge(question);
    let answer;
    if (/needs context/i.test(question)) answer = "Needs context means the response needs additional or corrected context. Explain what is missing and verify it against the relevant source.";
    else if (/unable to determine/i.test(question)) answer = "Unable to determine means there is not enough reliable evidence to make a decision. Explain what needs verification.";
    else if (/accurate/i.test(question)) answer = "Accurate means the response agrees with the information you have verified. Check the source and its limitations before choosing it.";
    else if (/blind analysis/i.test(question)) answer = "A blind analysis is an independent assessment made without relying on the other reviewers' conclusions.";
    else if (/expir|overdue|time/i.test(question)) answer = "Expired means the target time passed; the ticket is still open for QA.";
    else if (/resolved|decision|quality|qa/i.test(question)) answer = "Resolved means a human QA recorded a decision. Open the thread to read it.";
    else if (/pending|waiting/i.test(question)) answer = "Pending means the ticket is waiting for a human QA decision.";
    else if (/agent|knowledge|kb/i.test(question)) answer = "Switch to the QA view, choose Review for QA on an open ticket and select Run 3 agents. Their findings are simulated and require human review.";
    else answer = "";
    const sources = documents.length
      ? documents.map(document => `Source: ${document.title}\nMatched keywords: ${document.matched.join(", ")}\nExcerpt: ${document.excerpt}\nLimit: ${document.limitation}`).join("\n\n")
      : "";
    return `You: ${question}${sources ? `\n\nJixy · simulated keyword search\n${sources}` : ""}${answer ? `\n\nWorkflow help (preset): ${answer}` : ""}${!sources && !answer ? "\n\nNo matching fictional article or preset answer found. Try a specific keyword or ask a human to verify a source." : ""}\n\nReview sources before making a decision. No live AI or real KB is connected.`;
  }
  function showJixyAnswer(question) {
    $("jixy-messages").textContent = answerJixy(question);
    $("jixy-messages").scrollTop = 0;
  }
  document.querySelectorAll("[data-jixy-help]").forEach(button => button.addEventListener("click", () => {
    $("qa-jixy-answer").textContent = answerJixy(button.dataset.jixyHelp);
  }));
  $("jixy-form").addEventListener("submit", event => {
    event.preventDefault();
    const input = $("jixy-input");
    const question = input.value.trim();
    if (!question) return;
    showJixyAnswer(question);
    input.value = "";
  });
  document.querySelectorAll("[data-jixy-example]").forEach(button => button.addEventListener("click", () => {
    showJixyAnswer(button.dataset.jixyExample);
    $("jixy-input").value = "";
  }));
  renderQueue();
})();
