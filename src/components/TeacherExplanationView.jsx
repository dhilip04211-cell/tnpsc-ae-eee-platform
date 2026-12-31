import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Compass,
  Database,
  GitBranch,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Ruler,
  Send,
  Sparkles,
  Table2,
  XCircle,
  Zap
} from 'lucide-react';
import { getExplainApiBase, isApiAvailable } from '../utils/runtimeEnv';
import { getLocalTeacherEntry, saveLocalTeacherEntry } from '../utils/teacherLocalDb';
import { MathInline, MathSymbol, MathUnit, TextbookFormulaBlock } from '../utils/teacherMath';
import TeacherDiagram from './TeacherDiagrams';

// Session memory cache keyed by `${questionId}|${lang}` so switching views is instantaneous
const explainMemoryCache = new Map();

function renderSmartCell(raw) {
  const txt = String(raw ?? '').trim();
  if (/^(true|correct|yes|valid|right|matches?|pass)$/i.test(txt)) {
    return <span className="tchr-cell-chip is-true">{txt}</span>;
  }
  if (/^(false|wrong|incorrect|no|invalid|trap|fail)$/i.test(txt)) {
    return <span className="tchr-cell-chip is-false">{txt}</span>;
  }
  return <MathInline text={txt} />;
}

function TeacherTable({ table, compact = false }) {
  if (!table || !Array.isArray(table.headers) || !table.headers.length || !Array.isArray(table.rows) || !table.rows.length) {
    return null;
  }
  return (
    <div className={`tchr-table-card ${compact ? 'is-compact' : ''}`}>
      <div className="tchr-section-label is-cyan">
        <Table2 size={13} />
        <span>{table.title || 'Structured Comparison Table'}</span>
      </div>
      <div className="tchr-table-scroll">
        <table className="tchr-table">
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th key={i}><MathInline text={h} /></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri}>
                {table.headers.map((_, ci) => (
                  <td key={ci}>{renderSmartCell(row?.[ci] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Full textbook-grade formula breakdown card:
 * - Clean KaTeX equation plate with equation number & Copy button
 * - Detailed "How This Formula Came" origin explanation
 * - Ordered intermediate LaTeX derivation lines
 * - "Every Letter Explained" symbol glossary table (Symbol | What It Describes | Unit | Role)
 * - Unit check & Special case exam note
 */
function FormulaBreakdownCard({ formula, index }) {
  const [highlightSym, setHighlightSym] = useState(null);
  if (!formula || !formula.latex) return null;

  const hasDeriv = Array.isArray(formula.derivationSteps) && formula.derivationSteps.length > 0;
  const hasVars = Array.isArray(formula.variables) && formula.variables.length > 0;

  return (
    <div className="tchr-fcard">
      <div className="tchr-fcard-head">
        <span className="tchr-fcard-idx">Formula {index + 1}</span>
        <strong className="tchr-fcard-title">{formula.label || 'Governing Formula'}</strong>
      </div>

      <TextbookFormulaBlock
        latex={formula.latex}
        eqNumber={index + 1}
      />

      {/* How this formula came */}
      {(formula.howItCame || hasDeriv) && (
        <div className="tchr-fcard-deriv">
          <div className="tchr-section-label is-indigo">
            <BookOpen size={13} />
            <span>How This Formula Came (Origin &amp; Derivation)</span>
          </div>
          {formula.howItCame && (
            <p className="tchr-fcard-story">
              <MathInline text={formula.howItCame} />
            </p>
          )}
          {hasDeriv && (
            <ol className="tchr-deriv-chain">
              {formula.derivationSteps.map((st, si) => (
                <li key={si} className="tchr-deriv-step">
                  <span className="tchr-deriv-num">{si + 1}</span>
                  <div className="tchr-deriv-body">
                    {st.note && (
                      <div className="tchr-deriv-note">
                        <MathInline text={st.note} />
                      </div>
                    )}
                    {st.latex && (
                      <div className="tchr-deriv-eq">
                        <TextbookFormulaBlock latex={st.latex} compact allowCopy={false} />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* Every letter explained */}
      {hasVars && (
        <div className="tchr-sym-section">
          <div className="tchr-section-label is-blue">
            <Ruler size={13} />
            <span>Every Letter &amp; Constant Explained</span>
          </div>
          <div className="tchr-table-scroll">
            <table className="tchr-table tchr-sym-table">
              <thead>
                <tr>
                  <th>Letter</th>
                  <th>What It Describes</th>
                  <th>SI Unit</th>
                  <th>Role / Meaning</th>
                </tr>
              </thead>
              <tbody>
                {formula.variables.map((v, vi) => (
                  <tr
                    key={vi}
                    className={highlightSym === vi ? 'is-row-active' : ''}
                    onMouseEnter={() => setHighlightSym(vi)}
                    onMouseLeave={() => setHighlightSym(null)}
                    onClick={() => setHighlightSym(highlightSym === vi ? null : vi)}
                  >
                    <td className="tchr-sym-cell">
                      <MathSymbol symbol={v.symbol} />
                    </td>
                    <td><MathInline text={v.name} /></td>
                    <td className="tchr-sym-unit"><MathUnit unit={v.unit} /></td>
                    <td className="tchr-sym-role"><MathInline text={v.role || '—'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Extra textbook checks: unit sanity & special case */}
      {(formula.unitCheck || formula.specialCase) && (
        <div className="tchr-fcard-meta">
          {formula.unitCheck && (
            <div className="tchr-fmeta-box is-unit">
              <strong>Unit Check:</strong> <MathInline text={formula.unitCheck} />
            </div>
          )}
          {formula.specialCase && (
            <div className="tchr-fmeta-box is-case">
              <strong>Exam Special Case:</strong> <MathInline text={formula.specialCase} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Normalize legacy v1/v2 saved entries smoothly so old caches keep working with crisp KaTeX math.
 */
function normalizeExplanationData(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const steps = Array.isArray(raw.stepByStep)
    ? raw.stepByStep.map((s) =>
        typeof s === 'string'
          ? { title: '', detail: s, highlight: '' }
          : { title: s?.title || '', detail: s?.detail || '', highlight: s?.highlight || '' }
      )
    : [];
  const wrongs = Array.isArray(raw.whyOthersWrong)
    ? raw.whyOthersWrong.map((w) => {
        if (typeof w === 'string') {
          const m = w.match(/^\(?([A-E])\)?[\s:.-]+(.*)$/i);
          return m ? { option: m[1].toUpperCase(), reason: m[2].trim() } : { option: '', reason: w };
        }
        return { option: w?.option || '', reason: w?.reason || '' };
      })
    : [];
  const formulas = Array.isArray(raw.formulas)
    ? raw.formulas.filter((f) => f && f.latex)
    : [];
  const whatIfRules = Array.isArray(raw.whatIfRules)
    ? raw.whatIfRules.filter((w) => w && w.change && w.effect)
    : [];
  const miniExample =
    raw.miniExample && (raw.miniExample.title || raw.miniExample.calculationLatex || raw.miniExample.result)
      ? raw.miniExample
      : null;

  return {
    originReason: raw.originReason || '',
    hook: raw.hook || '',
    conceptBridge: raw.conceptBridge || '',
    relatedFormula: raw.relatedFormula || '',
    formulas,
    stepByStep: steps.filter((s) => s.detail),
    summaryTable: raw.summaryTable || null,
    diagram: raw.diagram || null,
    whatIfRules,
    miniExample,
    highlights: Array.isArray(raw.highlights) ? raw.highlights.filter(Boolean) : [],
    whyOthersWrong: wrongs.filter((w) => w.reason),
    examShortcut: raw.examShortcut || ''
  };
}

const DOUBT_CHIPS = [
  'Derive every formula step-by-step from scratch',
  'Explain every symbol and unit in detail',
  'Give a simple numerical example',
  'Explain this simply in Tamil + English'
];

/**
 * High-impact, persistent AI Teacher Explanation + Follow-Up Extra Doubt Q&A widget.
 * Saves every explanation and every extra doubt permanently in local IndexedDB & local SQLite.
 */
export function TeacherExplainBox({ q, unitTitle = '', topicTitle = '', meta }) {
  const questionId = String(q?.id || '');
  const questionText = String(q?.question || q?.questionText || '').trim();
  const options = q?.options || {};
  const correctKey = String(q?.correctKey || q?.correctOption || q?.verifiedAnswer || '').toUpperCase().trim();
  const shortExplanation = String(q?.explanation || '');

  const [lang, setLang] = useState('en');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entry, setEntry] = useState(() => explainMemoryCache.get(`${questionId}|en`) || null);
  const [savedExists, setSavedExists] = useState(() => explainMemoryCache.has(`${questionId}|en`));

  // Extra doubt Q&A state
  const [doubtInput, setDoubtInput] = useState('');
  const [askingDoubt, setAskingDoubt] = useState(false);
  const [doubtError, setDoubtError] = useState('');

  // Silently check saved explanation in browser IndexedDB first, then local SQLite server when available
  useEffect(() => {
    const cacheKey = `${questionId}|${lang}`;
    const mem = explainMemoryCache.get(cacheKey) || null;
    setEntry(mem);
    setSavedExists(Boolean(mem));
    setError('');
    setDoubtError('');

    if (mem || !questionText) return undefined;

    let cancelled = false;

    const applySaved = (payload) => {
      if (cancelled) return;
      explainMemoryCache.set(cacheKey, payload);
      setEntry(payload);
      setSavedExists(true);
    };

    getLocalTeacherEntry(questionId, questionText, lang)
      .then((localRow) => {
        if (cancelled) return;
        if (localRow?.explanation) {
          applySaved({
            explanationKey: localRow.explanationKey || '',
            explanation: normalizeExplanationData(localRow.explanation),
            doubts: Array.isArray(localRow.doubts) ? localRow.doubts : [],
            cached: true,
            savedAt: localRow.savedAt || ''
          });
          return;
        }
        if (!isApiAvailable()) return;
        const qs = new URLSearchParams({
          questionId,
          question: questionText.slice(0, 600),
          language: lang
        });
        return fetch(`${getExplainApiBase()}/explain/saved?${qs.toString()}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            if (cancelled || !json?.found || !json?.explanation) return;
            const normalized = normalizeExplanationData(json.explanation);
            const doubtsList = Array.isArray(json.doubts) ? json.doubts : [];
            const payload = {
              explanationKey: json.explanationKey,
              explanation: normalized,
              doubts: doubtsList,
              cached: true,
              savedAt: json.savedAt || ''
            };
            applySaved(payload);
            saveLocalTeacherEntry({
              questionId,
              questionText,
              lang,
              explanationKey: json.explanationKey,
              explanation: normalized,
              doubts: doubtsList,
              savedAt: json.savedAt || ''
            });
          });
      })
      .catch(() => {
        // Silent probe only
      });

    return () => {
      cancelled = true;
    };
  }, [questionId, questionText, lang]);

  const fetchExplanation = async (targetLang = lang, forceRefresh = false) => {
    const cacheKey = `${questionId}|${targetLang}`;
    setExpanded(true);

    if (!forceRefresh && explainMemoryCache.has(cacheKey)) {
      setEntry(explainMemoryCache.get(cacheKey));
      setSavedExists(true);
      setError('');
      return;
    }

    if (!forceRefresh) {
      const localRow = await getLocalTeacherEntry(questionId, questionText, targetLang);
      if (localRow?.explanation) {
        const payload = {
          explanationKey: localRow.explanationKey || '',
          explanation: normalizeExplanationData(localRow.explanation),
          doubts: Array.isArray(localRow.doubts) ? localRow.doubts : [],
          cached: true,
          savedAt: localRow.savedAt || ''
        };
        explainMemoryCache.set(cacheKey, payload);
        setEntry(payload);
        setSavedExists(true);
        setError('');
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${getExplainApiBase()}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          question: questionText,
          options,
          correctKey,
          shortExplanation,
          unitTitle,
          topicTitle,
          subtopic: q?.subtopic || '',
          chapter: q?.chapter || '',
          bookPart: q?.bookPart || q?.sourceLabel || '',
          language: targetLang,
          forceRefresh
        })
      });
      const contentType = String(res.headers.get('content-type') || '');
      const json = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
      if (!res.ok) {
        if (res.status === 404 || !contentType.includes('application/json')) {
          throw new Error(
            'Teacher API endpoint was not found on this deployment. Redeploy with the latest code and verify GEMINI_API_KEY is set in Vercel Environment Variables.'
          );
        }
        throw new Error(json?.error || `Explanation request failed (${res.status})`);
      }
      if (!json?.explanation) {
        throw new Error('Server returned an empty teacher explanation.');
      }
      const normalized = normalizeExplanationData(json.explanation);
      const existingDoubts =
        Array.isArray(json.doubts) && json.doubts.length > 0
          ? json.doubts
          : Array.isArray(entry?.doubts) && forceRefresh
          ? entry.doubts
          : [];
      const payload = {
        explanationKey: json.explanationKey || '',
        explanation: normalized,
        doubts: existingDoubts,
        cached: Boolean(json.cached),
        savedAt: json.savedAt || new Date().toISOString()
      };
      explainMemoryCache.set(cacheKey, payload);
      setEntry(payload);
      setSavedExists(true);
      await saveLocalTeacherEntry({
        questionId,
        questionText,
        lang: targetLang,
        explanationKey: payload.explanationKey,
        explanation: normalized,
        doubts: existingDoubts,
        savedAt: payload.savedAt
      });
    } catch (err) {
      const msg = String(err?.message || 'Unknown error');
      const url = `${getExplainApiBase()}/explain`;
      if (/failed to fetch|networkerror/i.test(msg)) {
        let detail = `Could not reach ${url} (${msg}).`;
        try {
          const probe = await fetch(`${getExplainApiBase()}/explain/status`, { cache: 'no-store' });
          const ct = String(probe.headers.get('content-type') || '');
          if (probe.ok && ct.includes('application/json')) {
            const st = await probe.json().catch(() => ({}));
            detail = st.available
              ? `The Teacher API server is online, but ${url} was interrupted or timed out (${msg}). Please tap Retry.`
              : `The Teacher API responded, but GEMINI_API_KEY is not configured in Vercel Environment Variables (or redeploy needed after adding it).`;
          } else {
            detail = `The Teacher API returned HTTP ${probe.status} (non-JSON). Push/redeploy the latest code with the /api/explain folder to Vercel.`;
          }
        } catch {
          detail = `Could not reach ${url} (${msg}). Check internet/ad-blocker and ensure the latest code (including the /api folder) is pushed to GitHub and redeployed on Vercel.`;
        }
        setError(detail);
      } else {
        setError(msg || 'Could not load teacher explanation.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAskDoubt = async (presetText = null) => {
    const text = String(presetText ?? doubtInput).trim();
    if (!text) return;
    if (!entry?.explanation) {
      setDoubtError('Generate the Teacher Explanation first, then ask follow-up doubts.');
      return;
    }
    setAskingDoubt(true);
    setDoubtError('');
    try {
      const res = await fetch(`${getExplainApiBase()}/explain/doubt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          explanationKey: entry.explanationKey || '',
          questionId,
          question: questionText,
          options,
          correctKey,
          language: lang,
          doubt: text,
          previousOriginReason: entry.explanation?.originReason || '',
          previousFormula: entry.explanation?.relatedFormula || entry.explanation?.formulas?.[0]?.latex || '',
          priorDoubts: Array.isArray(entry.doubts) ? entry.doubts.slice(-6) : []
        })
      });
      const contentType = String(res.headers.get('content-type') || '');
      const json = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
      if (!res.ok) {
        throw new Error(json?.error || `Could not answer doubt (${res.status})`);
      }
      const nextDoubts = Array.isArray(json.doubts)
        ? json.doubts
        : [...(entry.doubts || []), json.doubt].filter(Boolean);
      const updated = {
        ...entry,
        explanationKey: json.explanationKey || entry.explanationKey || '',
        doubts: nextDoubts
      };
      explainMemoryCache.set(`${questionId}|${lang}`, updated);
      setEntry(updated);
      setDoubtInput('');
      await saveLocalTeacherEntry({
        questionId,
        questionText,
        lang,
        explanationKey: updated.explanationKey,
        explanation: updated.explanation,
        doubts: nextDoubts,
        savedAt: updated.savedAt || new Date().toISOString()
      });
    } catch (err) {
      const msg = String(err?.message || 'Unknown error');
      if (/failed to fetch|networkerror/i.test(msg)) {
        setDoubtError(`Could not reach ${getExplainApiBase()}/explain/doubt (${msg}). Check your connection or Vercel deployment.`);
      } else {
        setDoubtError(msg || 'Failed to answer your doubt.');
      }
    } finally {
      setAskingDoubt(false);
    }
  };

  const data = entry?.explanation || null;
  const doubts = entry?.doubts || [];
  const hasRichFormulas = Boolean(data?.formulas?.length > 0);
  const isLegacyEntry = Boolean(data && !hasRichFormulas && data.relatedFormula);
  const ctaLabel = savedExists
    ? 'Open Saved Teacher Explanation'
    : meta?.isDerivation || meta?.isShortExp
    ? 'Teacher Explanation (Formulas + Symbols + Diagram)'
    : 'Teacher Explanation';

  if (!questionText) return null;

  return (
    <div className="yct-teacher-wrap tchr-root">
      <div className="yct-teacher-bar">
        <div className="yct-teacher-lang" role="group" aria-label="Explanation language">
          <button
            type="button"
            className={`yct-lang-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            English
          </button>
          <button
            type="button"
            className={`yct-lang-btn ${lang === 'ta-en' ? 'active' : ''}`}
            onClick={() => setLang('ta-en')}
          >
            தமிழ் + Eng
          </button>
        </div>

        <div className="tchr-bar-actions">
          {savedExists && (
            <span className="tchr-saved-meta" title="Saved in local database — loads instantly">
              <Database size={12} /> Saved locally{doubts.length ? ` · ${doubts.length} doubt${doubts.length > 1 ? 's' : ''}` : ''}
            </span>
          )}

          {!data || !expanded ? (
            <button
              type="button"
              className="yct-teacher-btn tchr-open-btn"
              disabled={loading}
              onClick={() => fetchExplanation(lang, false)}
            >
              {loading ? <Loader2 size={14} className="yct-spin" /> : <GraduationCap size={15} />}
              {loading ? 'Generating Textbook Explanation…' : ctaLabel}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="yct-teacher-refresh"
                disabled={loading}
                onClick={() => fetchExplanation(lang, true)}
                title="Regenerate with textbook formulas, full symbol legends & interactive diagram"
              >
                {loading ? <Loader2 size={13} className="yct-spin" /> : <RefreshCw size={13} />}
                Refresh
              </button>
              <button
                type="button"
                className="yct-teacher-refresh"
                onClick={() => setExpanded(false)}
              >
                Hide
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="yct-teacher-error" role="alert">
          <AlertCircle size={15} />
          <span>{error}</span>
          <button type="button" onClick={() => fetchExplanation(lang, false)}>Retry</button>
        </div>
      )}

      {expanded && data && (
        <div className="tchr-card">
          <div className="tchr-card-head">
            <div className="tchr-card-title">
              <GraduationCap size={18} />
              <div>
                <strong>AI Teacher Textbook Explanation</strong>
                <span>
                  {lang === 'ta-en' ? 'Tamil + English' : 'English'} · Origin · Formulas &amp; Symbols · Diagram
                </span>
              </div>
            </div>
            <span className={`tchr-source-meta ${entry?.cached ? 'is-db' : 'is-new'}`}>
              <Database size={12} />
              {entry?.cached ? 'Loaded locally' : 'Saved locally'}
            </span>
          </div>

          {isLegacyEntry && (
            <div className="tchr-upgrade-banner">
              <span>
                Showing an earlier saved note. Tap to generate full textbook derivations, every-letter symbol legends, and interactive diagrams.
              </span>
              <button
                type="button"
                className="tchr-upgrade-btn"
                disabled={loading}
                onClick={() => fetchExplanation(lang, true)}
              >
                {loading ? <Loader2 size={13} className="yct-spin" /> : <Sparkles size={13} />}
                Upgrade to Textbook Format
              </button>
            </div>
          )}

          {/* 1. ORIGIN — WHY THIS ANSWER CAME */}
          {data.originReason && (
            <div className="tchr-block is-origin">
              <div className="tchr-section-label is-indigo">
                <Compass size={14} />
                <span>Origin — Why This Answer Came</span>
              </div>
              <p><MathInline text={data.originReason} /></p>
            </div>
          )}

          {/* 2. Intuition Hook */}
          {data.hook && (
            <div className="tchr-block is-hook">
              <div className="tchr-section-label is-amber">
                <Lightbulb size={14} />
                <span>Real-World Intuition</span>
              </div>
              <p><MathInline text={data.hook} /></p>
            </div>
          )}

          {/* 3. Concept Bridge */}
          {data.conceptBridge && (
            <div className="tchr-block is-bridge">
              <div className="tchr-section-label is-blue">
                <Sparkles size={14} />
                <span>Connect the Dots</span>
              </div>
              <p><MathInline text={data.conceptBridge} /></p>
            </div>
          )}

          {/* 4. Full Textbook Formula Breakdown Cards OR clean KaTeX fallback */}
          {hasRichFormulas ? (
            <div className="tchr-formulas-group">
              {data.formulas.map((f, idx) => (
                <FormulaBreakdownCard key={idx} formula={f} index={idx} />
              ))}
            </div>
          ) : (
            data.relatedFormula && (
              <TextbookFormulaBlock
                latex={data.relatedFormula}
                label="Core Governing Formula / Rule"
                eqNumber={1}
              />
            )
          )}

          {/* 5. Innovative High-Contrast Interactive Diagram */}
          <TeacherDiagram diagram={data.diagram} />

          {/* 6. "What If?" Proportionality Rules */}
          {data.whatIfRules?.length > 0 && (
            <div className="tchr-whatif-wrap">
              <div className="tchr-section-label is-purple">
                <GitBranch size={14} />
                <span>What-If Proportionality Checks (Quick Exam Logic)</span>
              </div>
              <div className="tchr-whatif-grid">
                {data.whatIfRules.map((rule, idx) => (
                  <div key={idx} className="tchr-whatif-card">
                    <div className="tchr-whatif-change"><MathInline text={rule.change} /></div>
                    <div className="tchr-whatif-arrow">→ <MathInline text={rule.effect} /></div>
                    {rule.reason && <div className="tchr-whatif-reason"><MathInline text={rule.reason} /></div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. Quick Worked Numerical Sanity Check */}
          {data.miniExample && (
            <div className="tchr-example-card">
              <div className="tchr-section-label is-teal">
                <Calculator size={14} />
                <span>{data.miniExample.title || 'Quick Numerical Check'}</span>
              </div>
              {data.miniExample.given && (
                <div className="tchr-example-given">
                  <strong>Given:</strong> <MathInline text={data.miniExample.given} />
                </div>
              )}
              {data.miniExample.calculationLatex && (
                <TextbookFormulaBlock
                  latex={data.miniExample.calculationLatex}
                  compact
                  allowCopy={false}
                />
              )}
              {data.miniExample.result && (
                <div className="tchr-example-result">
                  <strong>Result:</strong> <MathInline text={data.miniExample.result} />
                </div>
              )}
            </div>
          )}

          {/* 8. Colorful Structured Summary / Comparison / Truth Table */}
          <TeacherTable table={data.summaryTable} />

          {/* 9. Detailed Numbered Step-by-Step Cards with Result Highlights */}
          {data.stepByStep?.length > 0 && (
            <div className="tchr-steps-wrap">
              <div className="tchr-section-label is-blue">
                <GraduationCap size={14} />
                <span>
                  {meta?.isMultiStatement
                    ? 'Statement-by-Statement Verification'
                    : meta?.isMatch
                    ? 'List-I ⇄ List-II Matching & Reason'
                    : meta?.isAssertion
                    ? 'Assertion & Reason Verification'
                    : 'Detailed Step-by-Step Solution'}
                </span>
              </div>
              <div className="tchr-steps-list">
                {data.stepByStep.map((step, idx) => (
                  <div key={idx} className="tchr-step-item">
                    <span className="tchr-step-num">{idx + 1}</span>
                    <div className="tchr-step-body">
                      <div className="tchr-step-head">
                        {step.title && <strong><MathInline text={step.title} /></strong>}
                        {step.highlight && (
                          <span className="tchr-step-hl">
                            <MathInline text={step.highlight} />
                          </span>
                        )}
                      </div>
                      <p><MathInline text={step.detail} /></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. Key Highlight Points */}
          {data.highlights?.length > 0 && (
            <div className="tchr-highlights-wrap">
              <div className="tchr-section-label is-teal">
                <Zap size={13} />
                <span>Key Highlights to Remember</span>
              </div>
              <div className="tchr-highlights-grid">
                {data.highlights.map((hl, idx) => (
                  <div key={idx} className="tchr-hl-chip">
                    <span className="tchr-hl-dot" />
                    <span><MathInline text={hl} /></span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. Why Wrong Options Are Traps */}
          {data.whyOthersWrong?.length > 0 && (
            <div className="tchr-block is-traps">
              <div className="tchr-section-label is-rose">
                <XCircle size={14} />
                <span>Why Other Options Are Wrong (Exam Traps)</span>
              </div>
              <div className="tchr-traps-list">
                {data.whyOthersWrong.map((w, idx) => (
                  <div key={idx} className="tchr-trap-row">
                    {w.option && <span className="tchr-trap-opt">{w.option}</span>}
                    <span><MathInline text={w.reason} /></span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 12. 10-Second Exam Shortcut */}
          {data.examShortcut && (
            <div className="tchr-block is-shortcut">
              <div className="tchr-section-label is-emerald">
                <Zap size={14} />
                <span>10-Second AE Exam Shortcut</span>
              </div>
              <p><MathInline text={data.examShortcut} /></p>
            </div>
          )}

          {/* 13. Interactive Follow-Up Extra Doubt Q&A (Saved in Local DB!) */}
          <div className="tchr-doubts-panel">
            <div className="tchr-doubts-head">
              <MessageSquarePlus size={15} />
              <strong>Still Have an Extra Doubt? Ask Teacher</strong>
              <span className="tchr-doubts-sub">Saved locally with every new answer</span>
            </div>

            {doubts.length > 0 && (
              <div className="tchr-doubt-thread">
                {doubts.map((item, i) => (
                  <div key={item.id || i} className="tchr-doubt-item">
                    <div className="tchr-doubt-q">
                      <HelpCircle size={14} />
                      <span>{item.doubt}</span>
                    </div>
                    <div className="tchr-doubt-a">
                      {item.answer?.directAnswer && (
                        <p className="tchr-doubt-direct">
                          <MathInline text={item.answer.directAnswer} />
                        </p>
                      )}
                      {item.answer?.originExplanation && (
                        <div className="tchr-doubt-origin">
                          <strong>Why (Origin):</strong> <MathInline text={item.answer.originExplanation} />
                        </div>
                      )}
                      {item.answer?.formulaOrRule && (
                        <TextbookFormulaBlock
                          latex={item.answer.formulaOrRule}
                          label="Formula / Rule"
                          compact
                        />
                      )}
                      {Array.isArray(item.answer?.variables) && item.answer.variables.length > 0 && (
                        <div className="tchr-table-scroll">
                          <table className="tchr-table tchr-sym-table">
                            <thead>
                              <tr>
                                <th>Letter</th>
                                <th>What It Describes</th>
                                <th>Unit</th>
                              </tr>
                            </thead>
                            <tbody>
                              {item.answer.variables.map((v, vi) => (
                                <tr key={vi}>
                                  <td className="tchr-sym-cell"><MathSymbol symbol={v.symbol} /></td>
                                  <td><MathInline text={v.name} /></td>
                                  <td className="tchr-sym-unit"><MathUnit unit={v.unit} /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {item.answer?.keyPoints?.length > 0 && (
                        <ul className="tchr-doubt-points">
                          {item.answer.keyPoints.map((kp, kIdx) => (
                            <li key={kIdx}><MathInline text={kp} /></li>
                          ))}
                        </ul>
                      )}
                      <TeacherTable table={item.answer?.miniTable} compact />
                      {item.answer?.takeaway && (
                        <div className="tchr-doubt-takeaway">
                          <Zap size={12} /> <span><MathInline text={item.answer.takeaway} /></span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="tchr-doubt-chips">
              {DOUBT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="tchr-doubt-chip"
                  disabled={askingDoubt}
                  onClick={() => handleAskDoubt(chip)}
                >
                  + {chip}
                </button>
              ))}
            </div>

            <form
              className="tchr-doubt-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskDoubt();
              }}
            >
              <input
                type="text"
                className="tchr-doubt-input"
                value={doubtInput}
                onChange={(e) => setDoubtInput(e.target.value)}
                placeholder="Type your extra doubt (e.g., 'Why did we divide by √3 here?')…"
                disabled={askingDoubt}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm tchr-doubt-send"
                disabled={askingDoubt || !doubtInput.trim()}
              >
                {askingDoubt ? <Loader2 size={14} className="yct-spin" /> : <Send size={14} />}
                {askingDoubt ? 'Thinking…' : 'Ask'}
              </button>
            </form>

            {doubtError && (
              <div className="yct-teacher-error" role="alert">
                <AlertCircle size={14} />
                <span>{doubtError}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
