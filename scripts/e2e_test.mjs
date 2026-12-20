import http from 'node:http';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const PORT = 3456;

function fetchJson(path, options = {}) {
  return fetch(`http://127.0.0.1:${PORT}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  }).then(async res => {
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  });
}

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetchJson('/api/health');
      if (r.status === 200 && r.data.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Server failed to start');
}

async function runTests() {
  const srv = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });
  srv.stderr.on('data', d => console.error('[SERVER STDERR]', d.toString()));
  srv.stdout.on('data', d => console.log('[SERVER STDOUT]', d.toString()));

  try {
    await waitForServer();

    // 1. Dashboard
    const dash = await fetchJson('/api/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.data.overview.totalUnits, 10);
    assert.equal(dash.data.overview.totalSyllabusQuestions, 200);
    assert.equal(dash.data.overview.totalTopics, 88);
    assert.equal(dash.data.overview.totalPaperOccurrences, 600);
    assert.equal(dash.data.units.length, 10);

    // 2. All 10 Unit pages + all 88 Topic pages
    let verifiedTopics = 0;
    const allSlugs = [];
    for (let u = 1; u <= 10; u++) {
      const uRes = await fetchJson(`/api/units/${u}`);
      assert.equal(uRes.status, 200);
      assert.ok(uRes.data.unit.officialSyllabusText.length > 50);
      assert.ok(uRes.data.topics.length >= 6);
      for (const t of uRes.data.topics) {
        allSlugs.push(t.slug);
      }
    }
    assert.equal(allSlugs.length, 88);

    for (const slug of allSlugs) {
      const tRes = await fetchJson(`/api/topics/${slug}`);
      assert.equal(tRes.status, 200, `Failed topic ${slug}`);
      assert.ok(tRes.data.explanation?.conceptOverview, `Missing conceptOverview on ${slug}`);
      assert.ok(tRes.data.explanation?.tamilExplanation, `Missing tamilExplanation on ${slug}`);
      assert.ok(tRes.data.formulas.length >= 1, `Missing formulas on ${slug}`);
      // Opening topic MUST NOT auto-mark completed!
      assert.equal(tRes.data.progress.completed, false, `Auto-completed ${slug}!`);
      verifiedTopics++;
    }

    // 3. Diagram static asset serving
    const diagRes = await fetch(`http://127.0.0.1:${PORT}/diagrams/2024_q144.png`);
    assert.equal(diagRes.status, 200);

    // 4. PYQ Bank filtering across 2024, 2025, 2026
    for (const yr of [2024, 2025, 2026]) {
      const pyqYr = await fetchJson(`/api/pyqs?year=${yr}&limit=10`);
      assert.equal(pyqYr.status, 200);
      assert.equal(pyqYr.data.total, 200, `Expected 200 PYQs for ${yr}`);
    }

    // 5. Topic progress toggle + bookmark + revision + practice set
    const firstSlug = allSlugs[0];
    const prog = await fetchJson(`/api/topics/${firstSlug}/progress`, {
      method: 'POST',
      body: JSON.stringify({ completed: true, bookmarked: true, needsRevision: true })
    });
    assert.equal(prog.status, 200);
    assert.equal(prog.data.completed, true);
    assert.equal(prog.data.bookmarked, true);
    assert.equal(prog.data.needsRevision, true);

    const pracSet = await fetchJson(`/api/topics/${firstSlug}/practice-set`, {
      method: 'POST',
      body: JSON.stringify({ limit: 10 })
    });
    assert.equal(pracSet.status, 200);
    assert.ok(pracSet.data.questions.length > 0);

    // 6. Full 200-question mock exam creation, answer-leak guard, autosave, and submit
    const fullMock = await fetchJson('/api/practice/create', {
      method: 'POST',
      body: JSON.stringify({ mode: 'full_mock' })
    });
    assert.equal(fullMock.status, 200);
    assert.equal(fullMock.data.totalQuestions, 200);

    const attemptLoad = await fetchJson(`/api/practice/attempts/${fullMock.data.attemptId}`);
    assert.equal(attemptLoad.status, 200);
    assert.equal(attemptLoad.data.attempt.status, 'in_progress');
    assert.equal(attemptLoad.data.questions.length, 200);
    // CRITICAL: Must NOT reveal correctOption or explanation before submission!
    for (const q of attemptLoad.data.questions) {
      assert.equal(q.correctOption, undefined, 'Leaked correctOption before submission!');
      assert.equal(q.explanation, undefined, 'Leaked explanation before submission!');
    }

    // Auto-save an answer
    const q0 = attemptLoad.data.questions[0];
    const patchRes = await fetchJson(`/api/practice/attempts/${fullMock.data.attemptId}`, {
      method: 'PATCH',
      body: JSON.stringify({ answers: { [q0.key]: 'A' }, currentIndex: 1, remainingSeconds: 10700 })
    });
    assert.equal(patchRes.status, 200);

    // Submit exam and check grading + unit breakdown
    const subRes = await fetchJson(`/api/practice/attempts/${fullMock.data.attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers: { [q0.key]: 'A' }, timeTakenSeconds: 100 })
    });
    assert.equal(subRes.status, 200);
    assert.equal(subRes.data.attempt.status, 'submitted');
    assert.equal(subRes.data.attempt.unitBreakdown.length, 10);
    assert.ok(subRes.data.questions[0].correctOption !== undefined);

    // 7. Revision endpoint
    const revRes = await fetchJson('/api/revision');
    assert.equal(revRes.status, 200);
    assert.ok(revRes.data.revisionTopics.length >= 1);

    // 8. Production HTML SPA serving
    const htmlRes = await fetch(`http://127.0.0.1:${PORT}/`);
    assert.equal(htmlRes.status, 200);
    const htmlTxt = await htmlRes.text();
    assert.ok(htmlTxt.includes('<div id="root"></div>'));

    console.log(`ALL E2E TESTS PASSED! Verified ${verifiedTopics} topics, 600 PYQs, 200-Q mock exam, persistence, and zero answer leaks.`);
  } finally {
    srv.kill();
  }
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
