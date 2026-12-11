import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true }, configFile: false, cacheDir: "node_modules/.vite-tests" });
after(() => vite.close());
const { applicability, completeCoverage, compareScore, instrumentItems, resultCounts, sourceEvidence, ageAt } =
  await vite.ssrLoadModule("/src/scoring.ts");
const { getInstrument } = await vite.ssrLoadModule("/src/cansData.ts");
const { encryptBackup, decryptBackup, demoState } = await vite.ssrLoadModule("/src/App.tsx");
const instrument = getInstrument("cans-5-17");
const context = { caregiver: "yes", placement: "none" };
const need = "517-life-family";
const strength = "517-str-school";
const binary = "517-ace-sexual";
const source = (id, value, note) => ({ id, scores: { [need]: value }, itemNotes: { [need]: note } });

test("blank and explicit zero have different meanings for needs, strengths and binaries", () => {
  const items = instrumentItems(instrument);
  assert.deepEqual(resultCounts(items, {}), { answered: 0, actionable: 0, useful: 0, binaryNo: 0 });
  assert.deepEqual(resultCounts(items, { [need]: 0, [strength]: 0, [binary]: 0 }),
    { answered: 3, actionable: 0, useful: 1, binaryNo: 1 });
});

test("fusion proposes a single explicit score and requires a decision for 1/2", () => {
  const one = sourceEvidence([source("A", 2), source("B", undefined)], need);
  assert.equal(one.count, 1);
  assert.equal(one.proposal, 2);
  assert.equal(one.discordant, false);
  const two = sourceEvidence([source("A", 2), source("B", 1)], need);
  assert.equal(two.discordant, true);
  assert.equal(two.proposal, undefined);
  assert.notEqual(one.fingerprint, two.fingerprint);
  assert.notEqual(two.fingerprint, sourceEvidence([source("A", 2, "Nuova nota"), source("B", 1)], need).fingerprint);
});

test("Nora's incomplete draft cannot be final and excludes transition at age nine", () => {
  const age = ageAt("2017-06-15", "2026-12-09");
  assert.equal(age, 9);
  const coverage = applicability(instrument, { [need]: 2, "517-tr-independent": 3 }, age, context);
  assert.equal(coverage.completed, 1);
  assert.equal(coverage.domains.some((domain) => domain.type === "transition"), false);
  assert.equal(completeCoverage(coverage), false);
  const scores = Object.fromEntries([...coverage.ids].map((id) => [id, 0]));
  assert.equal(completeCoverage(applicability(instrument, scores, age, context)), true);
});

test("module gates use screening, caregiver, placement and explicit abuse response", () => {
  for (const id of ["cans-0-5", "cans-5-17"]) {
    const form = getInstrument(id);
    const prefix = id === "cans-0-5" ? "05" : "517";
    const trigger = prefix === "05" ? "05-risk-trauma-adjustment" : "517-emo-trauma-adjustment";
    const ids = (scores, options = context) => applicability(form, scores, 5, options).ids;
    assert.equal(ids({ [trigger]: 0 }).has(prefix + "-ace-sexual"), false);
    assert.equal(ids({ [trigger]: 1 }).has(prefix + "-ace-sexual"), true);
    assert.equal(ids({ [trigger]: 1, [prefix + "-ace-sexual"]: 0 }).has(prefix + "-abuse-duration"), false);
    assert.equal(ids({ [trigger]: 1, [prefix + "-ace-sexual"]: 1 }).has(prefix + "-abuse-duration"), true);
    const placements = ids({}, { caregiver: "none", placement: "foster" });
    assert.equal([...placements].some((item) => item.includes("-place-")), false);
    assert.equal([...placements].some((item) => item.includes("-current-")), true);
  }
});

test("a missing T1 value is not a change from T0", () => {
  assert.equal(compareScore(2, undefined), "Non confrontabile");
  assert.equal(compareScore(undefined, 0), "Non confrontabile");
  assert.equal(compareScore(2, 0), "Diminuito");
});

test("transition is age gated and needs explicit review of the manual's cross-references", () => {
  const scores = { "517-life-independent": 0, "517-tr-independent": 2 };
  assert.equal(applicability(instrument, scores, 15, context).ids.has("517-tr-independent"), false);
  const coverage = applicability(instrument, scores, 16, context);
  assert.equal(coverage.ids.has("517-tr-independent"), true);
  assert.match(coverage.pending.join(" "), /Vita indipendente/);
  assert.match(coverage.pending.join(" "), /Aderenza al farmaco/);
  assert.equal(applicability(instrument, scores, 22, context).ids.has("517-tr-independent"), false);
});

test("decrypt a legacy backup and re-export without inventing or losing scores", async () => {
  const passphrase = "fixture-only-passphrase";
  const legacy = { app: "CANS Studio", schemaVersion: 3, installationId: "test",
    patients: [], assessments: [{ id: "T0", instrumentId: "cans-5-17", status: "final",
      finalScores: { [need]: 0 }, administrations: [source("A", 0)] }] };
  const salt = new Uint8Array(16).fill(41);
  const iv = new Uint8Array(12).fill(17);
  const password = await crypto.subtle.importKey("raw", Buffer.from(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: 100000, salt },
    password, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const payload = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, Buffer.from(JSON.stringify(legacy)));
  const b64 = (bytes) => Buffer.from(bytes).toString("base64");
  const backup = { format: "CANS Studio encrypted backup", version: 1,
    kdf: { name: "PBKDF2", hash: "SHA-256", iterations: 100000, salt: b64(salt) },
    cipher: { name: "AES-GCM", iv: b64(iv) }, payload: b64(payload) };
  const imported = await decryptBackup(backup, passphrase);
  assert.equal(imported.assessments[0].status, "draft");
  assert.equal(imported.assessments[0].legacyReview, true);
  assert.equal(imported.assessments[0].finalScores[need], 0);
  assert.equal(imported.assessments[0].finalScores[strength], undefined);
  const exported = await encryptBackup(imported, passphrase);
  assert.deepEqual((await decryptBackup(exported, passphrase)).assessments,
    JSON.parse(JSON.stringify(imported.assessments)));
});

test("Luca demo case demonstrates 3-source fusion with item notes and resolved discordances", () => {
  const state = demoState();
  const luca = state.patients.find((patient) => patient.id === "demo-luca");
  assert.ok(luca);
  const lucaAssessments = state.assessments.filter((entry) => entry.patientId === luca.id);
  assert.equal(lucaAssessments.length, 2);

  for (const assessment of lucaAssessments) {
    assert.equal(assessment.status, "final");
    assert.equal(assessment.verifiedScoring, true);
    assert.equal(assessment.administrations.length, 3);

    const school = assessment.administrations.find((admin) => admin.respondentRole.includes("Insegnante"));
    assert.ok(school);
    assert.equal(school.scores["517-life-sleep"], undefined);
    assert.equal(school.scores["517-care-stress"], undefined);

    for (const admin of assessment.administrations) {
      assert.equal(admin.status, "completed");
      assert.ok(Object.values(admin.itemNotes).filter(Boolean).length >= 5);
      assert.ok(admin.notes.trim().length > 0);
    }

    const age = ageAt(luca.birthDate, assessment.date);
    const coverage = applicability(instrument, assessment.finalScores, age, assessment.context ?? {});
    assert.equal(completeCoverage(coverage), true);

    let discordantCount = 0;
    for (const itemId of coverage.ids) {
      const evidence = sourceEvidence(assessment.administrations, itemId);
      assert.equal(assessment.fusionEvidence?.[itemId], evidence.fingerprint);
      assert.notEqual(assessment.finalScores[itemId], undefined);
      if (evidence.discordant) {
        discordantCount += 1;
        assert.ok(assessment.finalItemNotes[itemId]?.trim(), `Missing fusion note for discordant item ${itemId}`);
      }
    }
    assert.ok(discordantCount >= 4, `Expected multiple discordant items, got ${discordantCount}`);
    assert.ok(assessment.finalNotes.trim().length > 0);
  }
});
