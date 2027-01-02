import React, { useState } from 'react';
import { Calculator, X, Trash2, Zap } from 'lucide-react';

// Safe recursive-descent math evaluator (NO eval / Function)
function evaluateMath(rawExpr, degMode = true) {
  const s = String(rawExpr || '')
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/gi, `(${Math.PI})`)
    .replace(/√\(/g, 'sqrt(');
  if (!s) return '';
  if (!/^[0-9+\-*/^().,a-zA-Z]+$/.test(s)) throw new Error('Invalid characters');

  let pos = 0;
  const peek = () => s[pos];
  const consume = () => s[pos++];

  const parseExpr = () => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = () => {
    let val = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const rhs = parsePower();
      if (op === '/' && rhs === 0) throw new Error('Divide by zero');
      val = op === '*' ? val * rhs : val / rhs;
    }
    return val;
  };

  const parsePower = () => {
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = () => {
    if (peek() === '+') { consume(); return parseUnary(); }
    if (peek() === '-') { consume(); return -parseUnary(); }
    return parsePrimary();
  };

  const parsePrimary = () => {
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (consume() !== ')') throw new Error('Missing )');
      return val;
    }
    const numMatch = s.slice(pos).match(/^(\d+(\.\d*)?|\.\d+)/);
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }
    const idMatch = s.slice(pos).match(/^[a-zA-Z]+/);
    if (idMatch) {
      const id = idMatch[0].toLowerCase();
      pos += id.length;
      if (id === 'pi') return Math.PI;
      if (id === 'e') return Math.E;
      if (peek() !== '(') throw new Error(`Unknown token ${id}`);
      consume(); // '('
      const arg = parseExpr();
      if (consume() !== ')') throw new Error('Missing )');
      const trig = degMode ? (arg * Math.PI) / 180 : arg;
      if (id === 'sqrt') return Math.sqrt(arg);
      if (id === 'sin') return Math.sin(trig);
      if (id === 'cos') return Math.cos(trig);
      if (id === 'tan') return Math.tan(trig);
      if (id === 'log') return Math.log10(arg);
      if (id === 'ln') return Math.log(arg);
      if (id === 'abs') return Math.abs(arg);
      throw new Error(`Unknown fn ${id}`);
    }
    throw new Error('Syntax error');
  };

  const result = parseExpr();
  if (pos < s.length || !Number.isFinite(result)) throw new Error('Invalid expression');
  return String(Math.round(result * 1e8) / 1e8);
}

const KEYS = [
  'sqrt(', '(', ')', '/',
  'sin(', 'cos(', 'tan(', '*',
  '7', '8', '9', '-',
  '4', '5', '6', '+',
  '1', '2', '3', '^',
  '0', '.', 'pi', 'log('
];

const EEE_SOLVERS = [
  {
    id: 'three_phase',
    label: '3-Phase Power',
    formula: 'P = √3 · VL · IL · cosφ',
    fields: [
      { key: 'vl', label: 'VL (V)', def: '415' },
      { key: 'il', label: 'IL (A)', def: '10' },
      { key: 'pf', label: 'cos φ', def: '0.8' }
    ],
    solve: (v) => {
      const vl = Number(v.vl);
      const il = Number(v.il);
      const pf = Math.max(0, Math.min(1, Number(v.pf)));
      const s = Math.sqrt(3) * vl * il;
      const p = s * pf;
      const q = s * Math.sqrt(Math.max(0, 1 - pf * pf));
      return [
        `P = ${(p / 1000).toFixed(3)} kW`,
        `Q = ${(q / 1000).toFixed(3)} kVAR`,
        `S = ${(s / 1000).toFixed(3)} kVA`
      ];
    }
  },
  {
    id: 'sync_slip',
    label: 'Sync Speed & Slip',
    formula: 'Ns = 120f / P,  s = (Ns - N) / Ns',
    fields: [
      { key: 'f', label: 'Freq f (Hz)', def: '50' },
      { key: 'p', label: 'Poles P', def: '4' },
      { key: 'n', label: 'Rotor N (rpm)', def: '1440' }
    ],
    solve: (v) => {
      const f = Number(v.f);
      const p = Math.max(2, Number(v.p));
      const n = Number(v.n);
      const ns = (120 * f) / p;
      const slip = ns > 0 ? (ns - n) / ns : 0;
      const fr = slip * f;
      return [
        `Ns = ${ns.toFixed(1)} rpm`,
        `Slip s = ${(slip * 100).toFixed(2)}% (${slip.toFixed(4)})`,
        `Rotor freq fr = ${fr.toFixed(2)} Hz`
      ];
    }
  },
  {
    id: 'rlc_res',
    label: 'RLC Resonance',
    formula: 'f0 = 1 / (2π√(LC)),  Q = (1/R)√(L/C)',
    fields: [
      { key: 'r', label: 'R (Ω)', def: '10' },
      { key: 'l', label: 'L (mH)', def: '100' },
      { key: 'c', label: 'C (µF)', def: '10' }
    ],
    solve: (v) => {
      const r = Math.max(1e-6, Number(v.r));
      const l = Math.max(1e-9, Number(v.l) * 1e-3);
      const c = Math.max(1e-12, Number(v.c) * 1e-6);
      const f0 = 1 / (2 * Math.PI * Math.sqrt(l * c));
      const w0 = 2 * Math.PI * f0;
      const q = (1 / r) * Math.sqrt(l / c);
      const bw = f0 / Math.max(1e-6, q);
      return [
        `f0 = ${f0.toFixed(2)} Hz (ω0 = ${w0.toFixed(1)} rad/s)`,
        `Quality Factor Q = ${q.toFixed(3)}`,
        `Bandwidth BW = ${bw.toFixed(2)} Hz`
      ];
    }
  },
  {
    id: 'pu_base',
    label: 'Per-Unit Base Z',
    formula: 'Zbase = kV² / MVA,  Ibase = MVA / (√3·kV)',
    fields: [
      { key: 'kv', label: 'Base kV', def: '11' },
      { key: 'mva', label: 'Base MVA', def: '10' }
    ],
    solve: (v) => {
      const kv = Math.max(1e-6, Number(v.kv));
      const mva = Math.max(1e-6, Number(v.mva));
      const zBase = (kv * kv) / mva;
      const iBase = (mva * 1000) / (Math.sqrt(3) * kv);
      return [
        `Zbase = ${zBase.toFixed(3)} Ω`,
        `Ibase = ${iBase.toFixed(2)} A`
      ];
    }
  },
  {
    id: 'xfmr_emf',
    label: 'Transformer EMF',
    formula: 'E = 4.44 · f · Φm · N',
    fields: [
      { key: 'f', label: 'Freq f (Hz)', def: '50' },
      { key: 'phi', label: 'Φm (mWb)', def: '20' },
      { key: 'n1', label: 'Turns N1', def: '500' },
      { key: 'n2', label: 'Turns N2', def: '100' }
    ],
    solve: (v) => {
      const f = Number(v.f);
      const phi = Number(v.phi) * 1e-3;
      const n1 = Math.max(1, Number(v.n1));
      const n2 = Number(v.n2);
      const e1 = 4.44 * f * phi * n1;
      const e2 = 4.44 * f * phi * n2;
      const k = n2 / n1;
      return [
        `E1 = ${e1.toFixed(2)} V`,
        `E2 = ${e2.toFixed(2)} V`,
        `Ratio K = N2/N1 = ${k.toFixed(4)}`
      ];
    }
  },
  {
    id: 'dc_eb',
    label: 'DC Motor Back EMF',
    formula: 'Eb = V - Ia·Ra,  T = (9.55 · Eb · Ia) / N',
    fields: [
      { key: 'v', label: 'Supply V (V)', def: '220' },
      { key: 'ia', label: 'Ia (A)', def: '20' },
      { key: 'ra', label: 'Ra (Ω)', def: '0.5' },
      { key: 'n', label: 'Speed N (rpm)', def: '1000' }
    ],
    solve: (v) => {
      const sup = Number(v.v);
      const ia = Number(v.ia);
      const ra = Number(v.ra);
      const n = Math.max(1, Number(v.n));
      const eb = sup - ia * ra;
      const pm = eb * ia;
      const tq = (9.5493 * pm) / n;
      return [
        `Back EMF Eb = ${eb.toFixed(2)} V`,
        `Mech Power = ${(pm / 1000).toFixed(3)} kW`,
        `Torque T = ${tq.toFixed(2)} N·m`
      ];
    }
  }
];

function buildDefaultInputs() {
  const map = {};
  for (const s of EEE_SOLVERS) {
    map[s.id] = {};
    for (const f of s.fields) map[s.id][f.key] = f.def;
  }
  return map;
}

export default function ExamScratchpad({ open, onClose, initialTab = 'calc' }) {
  const [tab, setTab] = useState(initialTab);
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');
  const [degMode, setDegMode] = useState(true);
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');
  const [solverId, setSolverId] = useState('three_phase');
  const [solverVals, setSolverVals] = useState(buildDefaultInputs);

  if (!open) return null;

  const calculate = () => {
    try {
      setErr('');
      setResult(evaluateMath(expr, degMode));
    } catch (e) {
      setErr(e.message || 'Error');
      setResult('');
    }
  };

  const activeSolver = EEE_SOLVERS.find((s) => s.id === solverId) || EEE_SOLVERS[0];
  const activeVals = solverVals[activeSolver.id] || {};
  const solverOutputs = (() => {
    try {
      return activeSolver.solve(activeVals);
    } catch {
      return ['Enter valid numbers'];
    }
  })();

  return (
    <aside className="scratchpad-drawer" aria-label="Calculator, EEE formula solvers and rough scratchpad">
      <div className="scratchpad-head">
        <span className="scratchpad-title"><Calculator size={16} /> AE Calculator &amp; Formula Lab</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close calculator">
          <X size={17} />
        </button>
      </div>

      <div className="scratchpad-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'calc'}
          className={`scratchpad-tab ${tab === 'calc' ? 'active' : ''}`}
          onClick={() => setTab('calc')}
        >
          <Calculator size={14} /> Scientific Calc
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'eee'}
          className={`scratchpad-tab ${tab === 'eee' ? 'active' : ''}`}
          onClick={() => setTab('eee')}
        >
          <Zap size={14} /> EEE Formulas
        </button>
      </div>

      {tab === 'calc' ? (
        <div className="calc-box">
          <div className="calc-mode-row">
            <button
              type="button"
              className={`chip-toggle ${degMode ? 'active' : ''}`}
              onClick={() => setDegMode(true)}
            >
              DEG
            </button>
            <button
              type="button"
              className={`chip-toggle ${!degMode ? 'active' : ''}`}
              onClick={() => setDegMode(false)}
            >
              RAD
            </button>
            <button type="button" className="btn-link" onClick={() => { setExpr(''); setResult(''); setErr(''); }}>
              Clear
            </button>
          </div>

          <input
            type="text"
            className="calc-input"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); calculate(); }
            }}
            placeholder="e.g. sqrt(3)*415*cos(30)"
            aria-label="Calculator expression"
          />

          {(result || err) && (
            <div className={`calc-result ${err ? 'is-err' : ''}`}>
              {err ? err : `= ${result}`}
            </div>
          )}

          <div className="calc-grid">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className="calc-btn"
                onClick={() => setExpr((prev) => prev + k)}
              >
                {k}
              </button>
            ))}
          </div>

          <button type="button" className="btn btn-primary btn-sm calc-eq-btn" onClick={calculate}>
            Calculate (=)
          </button>
        </div>
      ) : (
        <div className="eee-solver-box">
          <select
            className="eee-solver-select"
            value={solverId}
            onChange={(e) => setSolverId(e.target.value)}
            aria-label="Select EEE formula solver"
          >
            {EEE_SOLVERS.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>

          <div className="eee-solver-formula">{activeSolver.formula}</div>

          <div className="eee-solver-fields">
            {activeSolver.fields.map((f) => (
              <label key={f.key} className="eee-solver-field">
                <span>{f.label}</span>
                <input
                  type="number"
                  step="any"
                  value={activeVals[f.key] ?? ''}
                  onChange={(e) =>
                    setSolverVals((prev) => ({
                      ...prev,
                      [activeSolver.id]: {
                        ...(prev[activeSolver.id] || {}),
                        [f.key]: e.target.value
                      }
                    }))
                  }
                />
              </label>
            ))}
          </div>

          <div className="eee-solver-results">
            {solverOutputs.map((line, i) => (
              <div key={i} className="eee-solver-out-line">{line}</div>
            ))}
          </div>
        </div>
      )}

      <div className="scratchpad-notes">
        <div className="scratchpad-notes-head">
          <span>Rough Work Notes</span>
          {notes && (
            <button type="button" className="btn-link" onClick={() => setNotes('')}>
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Jot KCL equations, phasor angles, or elimination steps..."
          rows={4}
        />
      </div>
    </aside>
  );
}
