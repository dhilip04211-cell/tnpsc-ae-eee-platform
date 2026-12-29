import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calculator,
  Cpu,
  GraduationCap,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Zap
} from 'lucide-react';
import katex from 'katex';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { getUnitCheatSheet } from '../data/unitCheatSheets';
import { addTrap } from '../utils/studyExtras';
import { startCountdownSession } from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';

function MathLine({ latex }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(String(latex || ''), { throwOnError: false, displayMode: true });
    } catch {
      return '';
    }
  }, [latex]);
  if (!latex) return null;
  if (!html) return <code className="ulab-fallback-math">{latex}</code>;
  return <div className="ulab-katex" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function UnitLabPanel({ unitNumber, unitRoman, unitTitle, onOpenYct, onOpenAuLinks }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const sheet = useMemo(() => getUnitCheatSheet(unitNumber), [unitNumber]);

  const formulas = useMemo(() => {
    const out = [];
    (sheet?.sections || []).forEach((sec) => {
      (sec.formulas || []).forEach((f, idx) => {
        out.push({
          id: `${unitNumber}_${sec.id}_${idx}`,
          sectionTitle: sec.title,
          ...f
        });
      });
    });
    return out;
  }, [sheet, unitNumber]);

  const [drillIdx, setDrillIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Quick calculators tailored for Code 400 numerical traps
  const [calcTab, setCalcTab] = useState('3ph');
  const [vl, setVl] = useState('415');
  const [il, setIl] = useState('25');
  const [pf, setPf] = useState('0.85');
  const [freq, setFreq] = useState('50');
  const [poles, setPoles] = useState('4');
  const [rotorN, setRotorN] = useState('1440');
  const [rVal, setRVal] = useState('10');
  const [lMh, setLMh] = useState('100');
  const [cUf, setCUf] = useState('100');
  const [zOld, setZOld] = useState('0.1');
  const [kvOld, setKvOld] = useState('11');
  const [kvNew, setKvNew] = useState('13.2');
  const [mvaOld, setMvaOld] = useState('25');
  const [mvaNew, setMvaNew] = useState('100');

  const currentFormula = formulas[drillIdx % Math.max(1, formulas.length)] || null;

  const startUnitMock = async (count) => {
    try {
      recordStudyHeartbeat();
      const res = await api.createPracticeExam({
        mode: 'unit',
        unitNumber: Number(unitNumber),
        count,
        sourceMix: 'mixed'
      });
      startCountdownSession({
        id: `ulab_mock_u${unitNumber}_${res.attemptId}`,
        title: `Unit ${unitRoman} Lab Mock (${count} Qs)`,
        subtitle: unitTitle,
        targetMinutes: Math.max(10, Math.round(count * 0.9)),
        route: `/exam/${res.attemptId}`,
        unitNumber: Number(unitNumber),
        subTab: 'unitlab'
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      showToast(e.message || 'Could not create unit mini-mock.', 'error');
    }
  };

  const saveFormulaAsTrap = () => {
    if (!currentFormula) return;
    const text = currentFormula.trap
      ? `${currentFormula.label}: ${currentFormula.trap}`
      : `${currentFormula.label} — verify formula & units carefully.`;
    addTrap({ tag: 'Formula Swap', unitNumber: Number(unitNumber), note: text });
    showToast('Saved to your 1-Line Trap Notebook!', 'success');
  };

  // Calculator results
  const vlNum = Number(vl) || 0;
  const ilNum = Number(il) || 0;
  const pfNum = Math.max(0, Math.min(1, Number(pf) || 0));
  const pKw = (Math.sqrt(3) * vlNum * ilNum * pfNum) / 1000;
  const sKva = (Math.sqrt(3) * vlNum * ilNum) / 1000;
  const qKvar = Math.sqrt(Math.max(0, sKva * sKva - pKw * pKw));
  const ns = (120 * (Number(freq) || 50)) / Math.max(2, Number(poles) || 4);
  const slipPct = ns > 0 ? ((ns - (Number(rotorN) || 0)) / ns) * 100 : 0;
  const lH = (Number(lMh) || 1) * 1e-3;
  const cF = (Number(cUf) || 1) * 1e-6;
  const rOhms = Math.max(0.01, Number(rVal) || 10);
  const f0 = 1 / (2 * Math.PI * Math.sqrt(lH * cF));
  const qSeries = (1 / rOhms) * Math.sqrt(lH / cF);
  const bwHz = f0 / Math.max(0.01, qSeries);
  const zPuNew =
    (Number(zOld) || 0) *
    Math.pow((Number(kvOld) || 1) / Math.max(0.01, Number(kvNew) || 1), 2) *
    ((Number(mvaNew) || 1) / Math.max(0.01, Number(mvaOld) || 1));

  return (
    <div className="ulab-wrap">
      <div className="plab-hero">
        <div>
          <div className="cs-eyebrow">
            <Activity size={14} />
            <span>UNIT {unitRoman} INTERACTIVE PRACTICE LAB · CODE 400</span>
          </div>
          <h2>{unitTitle} Lab, Formula Drill &amp; Timed Mini-Mocks</h2>
          <p className="cs-hero-desc">
            Every unit now gets its own interactive Lab — launch timed practice mocks, test yourself on real cheat-sheet formulas &amp; traps, and verify numericals with the quick EEE calculator.
          </p>
        </div>
        <div className="ulab-hero-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => startUnitMock(25)}>
            <Play size={14} /> 25-Q Unit Mock
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenYct}>
            <Cpu size={14} /> YCT Practice
          </button>
          {onOpenAuLinks && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuLinks}>
              <GraduationCap size={14} /> AU Links
            </button>
          )}
        </div>
      </div>

      {/* Timed Mini-Mock Launcher Strip */}
      <div className="ulab-mock-strip">
        {[
          { count: 15, mins: 14, label: 'Speed Sprint', desc: '54s/Q pace drill' },
          { count: 25, mins: 22, label: 'Standard Unit Mock', desc: 'Full unit weightage' },
          { count: 35, mins: 31, label: 'Deep Mastery Mock', desc: 'PYQ + tough numericals' }
        ].map((m) => (
          <div key={m.count} className="ulab-mock-card">
            <div>
              <strong>{m.label} · {m.count} Qs</strong>
              <small>{m.desc} (~{m.mins} min countdown)</small>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => startUnitMock(m.count)}>
              <Zap size={13} /> Start
            </button>
          </div>
        ))}
      </div>

      <div className="ulab-grid">
        {/* Formula & Trap Quick-Check Drill */}
        <section className="mon-card">
          <div className="mon-card-head">
            <h3><Sparkles size={16} /> Unit {unitRoman} Formula &amp; Trap Drill</h3>
            <span className="muted-text small">
              {formulas.length > 0 ? `${(drillIdx % formulas.length) + 1} / ${formulas.length}` : '0 formulas'}
            </span>
          </div>
          {!currentFormula ? (
            <div className="mon-empty-inline">
              No cheat-sheet formulas found for this unit yet. Open YCT Notes or Syllabus Topics to practice.
            </div>
          ) : (
            <div className="ulab-drill-card">
              <div className="ulab-drill-sec">{currentFormula.sectionTitle}</div>
              <h4>{currentFormula.label}</h4>
              {!revealed ? (
                <div className="ulab-drill-hidden">
                  <p>Recall the exact formula, unit ({currentFormula.unit || 'check unit'}), and common exam trap before revealing.</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setRevealed(true)}>
                    Reveal Formula &amp; Trap
                  </button>
                </div>
              ) : (
                <div className="ulab-drill-answer">
                  <MathLine latex={currentFormula.latex} />
                  {currentFormula.unit && <div className="ulab-unit-line">Unit: <strong>{currentFormula.unit}</strong></div>}
                  {currentFormula.shortcut && <p className="ulab-shortcut"><strong>Shortcut:</strong> {currentFormula.shortcut}</p>}
                  {currentFormula.trap && (
                    <p className="ulab-trap">
                      <AlertTriangle size={14} /> <span><strong>Trap:</strong> {currentFormula.trap}</span>
                    </p>
                  )}
                  {currentFormula.tamil && <p className="ulab-tamil">{currentFormula.tamil}</p>}
                </div>
              )}
              <div className="mon-row-actions ulab-drill-foot">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setDrillIdx((i) => (i - 1 + formulas.length) % formulas.length);
                    setRevealed(false);
                  }}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={saveFormulaAsTrap}
                >
                  <Plus size={13} /> Save to Trap Notebook
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setDrillIdx((i) => (i + 1) % formulas.length);
                    setRevealed(false);
                  }}
                >
                  Next <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}
          <div className="ulab-flash-cta">
            <Link to="/monitor?tab=extras" className="btn btn-secondary btn-sm">
              <RotateCcw size={13} /> Open Full 10-Min Formula Flashcard Sprint
            </Link>
          </div>
        </section>

        {/* Built-in Quick EEE Engineering Calculator */}
        <section className="mon-card">
          <div className="mon-card-head">
            <h3><Calculator size={16} /> Quick EEE Verification Calculator</h3>
            <span className="muted-text small">Double-check √3, slip, f₀ &amp; pu</span>
          </div>
          <div className="nbell-filters">
            {[
              { id: '3ph', label: '3φ Power' },
              { id: 'machine', label: 'Ns & Slip' },
              { id: 'rlc', label: 'RLC f₀ / Q' },
              { id: 'pu', label: 'Per-Unit Base' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`nbell-filter-btn ${calcTab === t.id ? 'active' : ''}`}
                onClick={() => setCalcTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {calcTab === '3ph' && (
            <div className="ulab-calc-body">
              <div className="ulab-inputs">
                <label>V<sub>L</sub> (V)<input type="number" value={vl} onChange={(e) => setVl(e.target.value)} /></label>
                <label>I<sub>L</sub> (A)<input type="number" value={il} onChange={(e) => setIl(e.target.value)} /></label>
                <label>cos φ<input type="number" step="0.05" min="0" max="1" value={pf} onChange={(e) => setPf(e.target.value)} /></label>
              </div>
              <div className="ulab-results">
                <div><span>Active P</span><strong>{pKw.toFixed(2)} kW</strong></div>
                <div><span>Apparent S</span><strong>{sKva.toFixed(2)} kVA</strong></div>
                <div><span>Reactive Q</span><strong>{qKvar.toFixed(2)} kVAR</strong></div>
                <div><span>Star V<sub>ph</sub></span><strong>{(vlNum / Math.sqrt(3)).toFixed(1)} V</strong></div>
              </div>
            </div>
          )}

          {calcTab === 'machine' && (
            <div className="ulab-calc-body">
              <div className="ulab-inputs">
                <label>Freq f (Hz)<input type="number" value={freq} onChange={(e) => setFreq(e.target.value)} /></label>
                <label>Poles P<input type="number" step="2" min="2" value={poles} onChange={(e) => setPoles(e.target.value)} /></label>
                <label>Rotor N (rpm)<input type="number" value={rotorN} onChange={(e) => setRotorN(e.target.value)} /></label>
              </div>
              <div className="ulab-results">
                <div><span>Sync N<sub>s</sub></span><strong>{ns.toFixed(0)} rpm</strong></div>
                <div><span>Slip s</span><strong>{slipPct.toFixed(2)}%</strong></div>
                <div><span>ω<sub>s</sub></span><strong>{((2 * Math.PI * ns) / 60).toFixed(1)} rad/s</strong></div>
                <div><span>Rotor f<sub>r</sub></span><strong>{((slipPct / 100) * (Number(freq) || 50)).toFixed(2)} Hz</strong></div>
              </div>
            </div>
          )}

          {calcTab === 'rlc' && (
            <div className="ulab-calc-body">
              <div className="ulab-inputs">
                <label>R (Ω)<input type="number" value={rVal} onChange={(e) => setRVal(e.target.value)} /></label>
                <label>L (mH)<input type="number" value={lMh} onChange={(e) => setLMh(e.target.value)} /></label>
                <label>C (µF)<input type="number" value={cUf} onChange={(e) => setCUf(e.target.value)} /></label>
              </div>
              <div className="ulab-results">
                <div><span>Resonance f₀</span><strong>{f0.toFixed(2)} Hz</strong></div>
                <div><span>Series Q</span><strong>{qSeries.toFixed(2)}</strong></div>
                <div><span>Bandwidth</span><strong>{bwHz.toFixed(2)} Hz</strong></div>
                <div><span>τ = L/R</span><strong>{((lH / rOhms) * 1000).toFixed(2)} ms</strong></div>
              </div>
            </div>
          )}

          {calcTab === 'pu' && (
            <div className="ulab-calc-body">
              <div className="ulab-inputs">
                <label>Z<sub>old</sub> (pu)<input type="number" step="0.01" value={zOld} onChange={(e) => setZOld(e.target.value)} /></label>
                <label>kV<sub>old</sub><input type="number" value={kvOld} onChange={(e) => setKvOld(e.target.value)} /></label>
                <label>kV<sub>new</sub><input type="number" value={kvNew} onChange={(e) => setKvNew(e.target.value)} /></label>
                <label>MVA<sub>old</sub><input type="number" value={mvaOld} onChange={(e) => setMvaOld(e.target.value)} /></label>
                <label>MVA<sub>new</sub><input type="number" value={mvaNew} onChange={(e) => setMvaNew(e.target.value)} /></label>
              </div>
              <div className="ulab-results">
                <div><span>Z<sub>pu,new</sub></span><strong>{zPuNew.toFixed(4)} pu</strong></div>
                <div><span>Base Z<sub>new</sub></span><strong>{(Math.pow(Number(kvNew) || 1, 2) / Math.max(0.01, Number(mvaNew) || 1)).toFixed(3)} Ω</strong></div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
