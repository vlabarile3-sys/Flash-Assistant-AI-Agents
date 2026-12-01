const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, searchKnowledge } = require("./agent.js");

test("Jixy finds fictional KB sources by whole keywords, including Italian synonyms", () => {
  const [bottles] = searchKnowledge("Can I bring GLASS bottles?");
  assert.match(bottles.title, /reusable bottles/);
  assert.match(bottles.excerpt, /glass bottles are not/);
  assert.deepEqual(bottles.matched, ["bottles", "glass"]);
  const [booking] = searchKnowledge("Posso modificare la prenotazione?");
  assert.match(booking.excerpt, /depend on availability/);
  assert.match(booking.limitation, /cannot check actual availability/);
});

test("Jixy reports no KB match for unrelated text or partial keyword matches", () => {
  assert.deepEqual(searchKnowledge("password assistance"), []);
  assert.deepEqual(searchKnowledge("something unrelated"), []);
  assert.deepEqual(searchKnowledge(""), []);
});

test("Jixy returns every matching source and ranks stronger keyword matches first", () => {
  const results = searchKnowledge("pass and glass bottles");
  assert.equal(results.length, 2);
  assert.match(results[0].title, /reusable bottles/);
  assert.match(results[1].title, /pass collection/);
});

test("the three agents compare conflicting human verdicts against a cited fictional KB", () => {
  const result = analyze({
    status: "pending", kbId: "booking",
    reviews: [
      { name: "Maya", verdict: "Needs context", comment: "Availability is uncertain." },
      { name: "Alex", verdict: "Accurate", comment: "I would accept the response." }
    ]
  });
  assert.match(result.human.summary, /different verdicts/);
  assert.equal(result.human.reviews[0].comment, "Availability is uncertain.");
  assert.match(result.human.reviews[0].check, /Rationale provided/);
  assert.match(result.knowledge.title, /Booking guide/);
  assert.match(result.knowledge.excerpt, /availability/);
  assert.equal(result.recommendation.verdict, "Needs context");
  assert.match(result.recommendation.reasoning, /1 of 2/);
});

test("the human review agent flags missing or short rationales without judging correctness", () => {
  const result = analyze({ status: "pending", kbId: "booking", reviews: [{ name: "R", verdict: "Accurate", comment: "OK" }] });
  assert.match(result.human.summary, /One human agent/);
  assert.match(result.human.reviews[0].check, /request clarification/i);
  assert.equal(result.recommendation.verdict, "Unable to determine");
  assert.match(result.recommendation.reasoning, /short rationale/);
});

test("an incomplete KB and conflicting reviews lead to verification, not a confident decision", () => {
  const result = analyze({
    status: "pending", kbId: "pass",
    reviews: [{ verdict: "Accurate", comment: "The stated step looks correct." }, { verdict: "Needs context", comment: "Other requirements may be missing." }]
  });
  assert.equal(result.recommendation.verdict, "Unable to determine");
  assert.match(result.recommendation.reasoning, /1 of 2/);
  assert.match(result.recommendation.reasoning, /incomplete/);
});

test("a missing KB or missing human reviews cannot produce a confident verdict", () => {
  const noKb = analyze({ status: "pending", kbId: null, reviews: [{ verdict: "Accurate" }] });
  assert.equal(noKb.knowledge.found, false);
  assert.equal(noKb.recommendation.verdict, "Unable to determine");
  const noReviews = analyze({ status: "pending", kbId: "booking", reviews: [] });
  assert.match(noReviews.human.summary, /No human agent/);
  assert.equal(noReviews.recommendation.verdict, "Unable to determine");
  assert.match(noReviews.recommendation.reasoning, /Request a human review/);
});

test("resolved tickets do not receive a new recommendation", () => {
  const result = analyze({ status: "resolved", kbId: "bottles", reviews: [{ verdict: "Accurate" }] });
  assert.equal(result.recommendation.verdict, null);
  assert.match(result.recommendation.reasoning, /already has a human QA decision/);
});

test("prototype property names are not accepted as KB documents", () => {
  const result = analyze({ status: "pending", kbId: "__proto__", reviews: [{ verdict: "Accurate" }] });
  assert.equal(result.knowledge.found, false);
});
