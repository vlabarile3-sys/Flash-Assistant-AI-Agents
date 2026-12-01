(function (root) {
  "use strict";

  const knowledgeBase = {
    bottles: {
      title: "Visitor rules · reusable bottles",
      excerpt: "Plastic and metal bottles are allowed; glass bottles are not. A refill station is available.",
      verdict: "Needs context",
      explanation: "The model response incorrectly includes glass bottles.",
      limitation: "This is a fictional example, not a live or verified policy."
    },
    pass: {
      title: "Visitor access · pass collection",
      excerpt: "Show the registration confirmation email at the service desk to collect a visitor pass.",
      verdict: "Accurate",
      explanation: "The response includes the step described in this fictional excerpt.",
      limitation: "The excerpt does not say whether identification or other documents are required.",
      incomplete: true
    },
    notifications: {
      title: "Workspace guide · notifications",
      excerpt: "Open Settings, choose Notifications, then save the preferred alert option.",
      verdict: "Accurate",
      explanation: "The response follows the steps in the fictional excerpt.",
      limitation: "The example does not verify a real workspace or current settings."
    },
    booking: {
      title: "Booking guide · appointment changes",
      excerpt: "Appointment changes at the welcome desk depend on availability.",
      verdict: "Needs context",
      explanation: "The model response says changes are always possible, omitting the availability condition.",
      limitation: "The example cannot check actual availability."
    }
  };

  const searchTerms = {
    bottles: ["bottle", "bottles", "glass", "refill", "borraccia", "borracce", "bottiglia", "bottiglie", "vetro"],
    pass: ["pass", "registration", "confirmation", "email", "registrazione", "conferma"],
    notifications: ["notification", "notifications", "alert", "alerts", "notifica", "notifiche", "avvisi"],
    booking: ["booking", "bookings", "appointment", "appointments", "prenotazione", "prenotazioni", "appuntamento", "appuntamenti"]
  };

  function searchKnowledge(question) {
    const words = new Set(question.toLowerCase().match(/[a-zà-ÿ]+/g) || []);
    return Object.entries(searchTerms)
      .map(([id, terms]) => {
        const matched = terms.filter(term => words.has(term));
        const { title, excerpt, limitation } = knowledgeBase[id];
        return { title, excerpt, limitation, matched };
      })
      .filter(document => document.matched.length > 0)
      .sort((a, b) => b.matched.length - a.matched.length);
  }

  function reviewAgent(ticket) {
    const reviews = ticket.reviews.map(review => ({
      name: review.name,
      verdict: review.verdict,
      comment: review.comment,
      hasRationale: typeof review.comment === "string" && review.comment.trim().length >= 15,
      check: typeof review.comment === "string" && review.comment.trim().length >= 15
        ? "Rationale provided; verify its accuracy."
        : "Rationale missing or too short; request clarification."
    }));
    const distinct = new Set(reviews.map(review => review.verdict));
    return {
      reviews,
      summary: reviews.length === 0
        ? "No human agent analyses are available yet."
        : reviews.length === 1
          ? "One human agent analysis is available. Check its rationale against the knowledge base."
        : distinct.size > 1
          ? "Human agents have different verdicts. Compare their rationales before deciding."
          : "Human agents share the same verdict. Check their rationales and the knowledge base before deciding."
    };
  }

  function knowledgeAgent(ticket) {
    const doc = Object.prototype.hasOwnProperty.call(knowledgeBase, ticket.kbId)
      ? knowledgeBase[ticket.kbId] : null;
    if (!doc) {
      return {
        found: false,
        summary: "No fictional knowledge-base article is linked to this ticket.",
        limitation: "The demo cannot search or verify a live knowledge base."
      };
    }
    return { found: true, ...doc };
  }

  function recommendationAgent(ticket, human, knowledge) {
    if (ticket.status === "resolved") {
      return {
        verdict: null,
        reasoning: "This ticket already has a human QA decision. Review the existing decision; these checks do not replace it."
      };
    }
    if (!knowledge.found) {
      return {
        verdict: "Unable to determine",
        reasoning: "No linked KB article is available. Locate and verify a relevant source before making a final decision."
      };
    }
    if (!human.reviews.length) {
      return {
        verdict: "Unable to determine",
        reasoning: "The fictional KB was found, but no human agent analysis is available to compare. Request a human review first."
      };
    }
    if (human.reviews.some(review => !review.hasRationale)) {
      return {
        verdict: "Unable to determine",
        reasoning: "The human review check found a missing or short rationale. Request clarification before relying on the KB assessment."
      };
    }
    const matches = human.reviews.filter(review => review.verdict === knowledge.verdict).length;
    const comparison = `${matches} of ${human.reviews.length} human verdicts match the example KB assessment (${knowledge.verdict}).`;
    if (knowledge.incomplete) {
      return {
        verdict: "Unable to determine",
        reasoning: `${comparison} The KB excerpt is incomplete: ${knowledge.limitation} QA should verify the missing information before deciding.`
      };
    }
    return {
      verdict: knowledge.verdict,
      reasoning: `${comparison} ${knowledge.explanation} QA should verify the excerpt and limitations, then make the final decision.`
    };
  }

  function analyze(ticket) {
    const human = reviewAgent(ticket);
    const knowledge = knowledgeAgent(ticket);
    return { human, knowledge, recommendation: recommendationAgent(ticket, human, knowledge) };
  }

  const api = { analyze, searchKnowledge };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DemoAgent = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
