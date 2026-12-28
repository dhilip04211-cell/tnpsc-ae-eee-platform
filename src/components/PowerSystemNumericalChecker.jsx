import React, { useState } from 'react';
import { Calculator, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { FormulaBlock } from './MathText';

const SOLVERS = [
  {
    id: 'pu',
    title: 'Per-Unit Base Change',
    formula: 'Z_{pu,\\text{new}} = Z_{pu,\\text{old}}\\left(\\frac{kV_{\\text{old}}}{kV_{\\text{new}}}\\right)^2\\left(\\frac{MVA_{\\text{new}}}{MVA_{\\text{old}}}\\right)',
    unit: 'pu',
    trap: 'Never invert the voltage ratio — old kV is on TOP, new MVA is on TOP!',
    fields: [
      { key: 'zOld', label: 'Z_old (pu)', def: 0.2 },
      { key: 'kvOld', label: 'Old Base kV', def: 11 },
      { key: 'mvaOld', label: 'Old Base MVA', def: 50 },
      { key: 'kvNew', label: 'New Base kV', def: 22 },
      { key: 'mvaNew', label: 'New Base MVA', def: 100 }
    ],
    solve: (v) => {
      const vRatio = Math.pow(v.kvOld / Math.max(v.kvNew, 0.001), 2);
      const sRatio = v.mvaNew / Math.max(v.mvaOld, 0.001);
      const ans = v.zOld * vRatio * sRatio;
      return {
        answer: ans,
        steps: [
          `Voltage ratio squared: (${v.kvOld} / ${v.kvNew})² = ${vRatio.toFixed(4)}`,
          `MVA ratio: ${v.mvaNew} / ${v.mvaOld} = ${sRatio.toFixed(4)}`,
          `Z_new = ${v.zOld} × ${vRatio.toFixed(4)} × ${sRatio.toFixed(4)} = ${ans.toFixed(4)} pu`
        ]
      };
    }
  },
  {
    id: 'string',
    title: 'Insulator String Efficiency',
    formula: '\\eta = \\frac{V_{\\text{total}}}{n \\cdot V_{\\text{bottom}}} \\times 100\\%',
    unit: '%',
    trap: 'Always divide by the BOTTOM disc voltage (closest to live conductor), NEVER the top disc!',
    fields: [
      { key: 'vTotal', label: 'Total Phase V (kV)', def: 37 },
      { key: 'nDiscs', label: 'Number of Discs (n)', def: 3 },
      { key: 'vBottom', label: 'Bottom Disc V (kV)', def: 15 }
    ],
    solve: (v) => {
      const denom = v.nDiscs * v.vBottom;
      const ans = (v.vTotal / Math.max(denom, 0.001)) * 100;
      return {
        answer: ans,
        steps: [
          `Denominator (n × V_bottom) = ${v.nDiscs} × ${v.vBottom} = ${denom.toFixed(2)} kV`,
          `String Efficiency η = (${v.vTotal} / ${denom.toFixed(2)}) × 100% = ${ans.toFixed(2)}%`
        ]
      };
    }
  },
  {
    id: 'sag',
    title: 'Conductor Sag (Level Supports)',
    formula: 'S = \\frac{w\\,L^2}{8\\,T}',
    unit: 'm',
    trap: 'If wind & ice act together, first combine vectorially: w = √((w_c + w_i)² + w_w²).',
    fields: [
      { key: 'w', label: 'Resultant Weight w (kg/m)', def: 1.2 },
      { key: 'L', label: 'Span Length L (m)', def: 200 },
      { key: 'T', label: 'Working Tension T (kg)', def: 2000 }
    ],
    solve: (v) => {
      const num = v.w * v.L * v.L;
      const den = 8 * Math.max(v.T, 0.001);
      const ans = num / den;
      return {
        answer: ans,
        steps: [
          `Numerator (w × L²) = ${v.w} × ${v.L}² = ${num.toFixed(1)}`,
          `Denominator (8 × T) = 8 × ${v.T} = ${den.toFixed(1)}`,
          `Sag S = ${num.toFixed(1)} / ${den.toFixed(1)} = ${ans.toFixed(3)} m`
        ]
      };
    }
  },
  {
    id: 'lfdf',
    title: 'Average Load from LF & DF',
    formula: 'P_{\\text{avg}} = LF \\times \\frac{\\sum P_{i,\\max}}{DF}',
    unit: 'MW',
    trap: 'Divide by Diversity Factor (DF ≥ 1), NEVER multiply by DF!',
    fields: [
      { key: 'sumP', label: 'Σ Indiv. Max Demand (MW)', def: 120 },
      { key: 'df', label: 'Diversity Factor (DF)', def: 1.5 },
      { key: 'lf', label: 'Load Factor (LF)', def: 0.6 }
    ],
    solve: (v) => {
      const gMax = v.sumP / Math.max(v.df, 0.001);
      const ans = v.lf * gMax;
      return {
        answer: ans,
        steps: [
          `Station Group Max Demand = ${v.sumP} / ${v.df} = ${gMax.toFixed(2)} MW`,
          `Average Load = ${v.lf} × ${gMax.toFixed(2)} = ${ans.toFixed(2)} MW`
        ]
      };
    }
  },
  {
    id: 'fault',
    title: 'LG vs 3φ Fault Current',
    formula: 'I_{LG} = \\frac{3E_a}{X_1 + X_2 + X_0 + 3X_n}, \\quad I_{3\\phi} = \\frac{E_a}{X_1}',
    unit: 'pu (LG)',
    trap: 'Remember the factor of 3 in front of neutral reactance Xn!',
    fields: [
      { key: 'x1', label: 'X₁ = X₂ (pu)', def: 0.25 },
      { key: 'x0', label: 'X₀ (pu)', def: 0.1 },
      { key: 'xn', label: 'Neutral Xₙ (pu)', def: 0 }
    ],
    solve: (v) => {
      const i3 = 1 / Math.max(v.x1, 0.001);
      const z0Eff = v.x0 + 3 * v.xn;
      const denom = 2 * v.x1 + z0Eff;
      const iLg = 3 / Math.max(denom, 0.001);
      return {
        answer: iLg,
        steps: [
          `Effective Zero-Seq X0_eff = ${v.x0} + 3(${v.xn}) = ${z0Eff.toFixed(3)} pu`,
          `3φ Fault |I_3φ| = 1 / ${v.x1} = ${i3.toFixed(3)} pu`,
          `LG Fault |I_LG| = 3 / (${v.x1} + ${v.x1} + ${z0Eff.toFixed(3)}) = 3 / ${denom.toFixed(3)} = ${iLg.toFixed(3)} pu`,
          `Comparison: ${iLg > i3 ? 'LG EXCEEDS 3φ!' : '3φ is higher than LG.'}`
        ]
      };
    }
  },
  {
    id: 'cb',
    title: 'CB Breaking & Making Current',
    formula: 'I_b = \\frac{MVA}{\\sqrt{3}\\,kV}, \\qquad I_m = 2.55\\,I_b',
    unit: 'kA (Im)',
    trap: 'Making current is PEAK (2.55 × Ib), whereas Breaking current is RMS!',
    fields: [
      { key: 'mva', label: 'Rated Breaking MVA', def: 1000 },
      { key: 'kv', label: 'Line Voltage (kV)', def: 33 }
    ],
    solve: (v) => {
      const ib = v.mva / (Math.sqrt(3) * Math.max(v.kv, 0.001));
      const im = 2.55 * ib;
      return {
        answer: im,
        steps: [
          `Symmetrical Breaking Current Ib = ${v.mva} / (1.732 × ${v.kv}) = ${ib.toFixed(2)} kA (RMS)`,
          `Making Current Im = 2.55 × ${ib.toFixed(2)} = ${im.toFixed(2)} kA (Peak)`
        ]
      };
    }
  }
];

export default function PowerSystemNumericalChecker() {
  const [selectedId, setSelectedId] = useState('pu');
  const solver = SOLVERS.find((s) => s.id === selectedId) || SOLVERS[0];

  const [inputs, setInputs] = useState(() =>
    Object.fromEntries(solver.fields.map((f) => [f.key, String(f.def)]))
  );
  const [userGuess, setUserGuess] = useState('');
  const [result, setResult] = useState(null);

  const switchSolver = (id) => {
    const next = SOLVERS.find((s) => s.id === id) || SOLVERS[0];
    setSelectedId(id);
    setInputs(Object.fromEntries(next.fields.map((f) => [f.key, String(f.def)])));
    setUserGuess('');
    setResult(null);
  };

  const handleCheck = () => {
    const numeric = {};
    for (const f of solver.fields) {
      numeric[f.key] = Number(inputs[f.key]);
      if (!Number.isFinite(numeric[f.key])) numeric[f.key] = f.def;
    }
    const solved = solver.solve(numeric);
    let verdict = 'shown';
    if (userGuess.trim() !== '') {
      const g = Number(userGuess);
      if (Number.isFinite(g)) {
        const tol = Math.max(0.05, Math.abs(solved.answer) * 0.03);
        verdict = Math.abs(g - solved.answer) <= tol ? 'correct' : 'wrong';
      }
    }
    setResult({ ...solved, verdict, guess: userGuess.trim() });
  };

  return (
    <div className="plab-card">
      <div className="plab-intro-line">
        <Calculator size={15} />
        <span>Solve the numerical on paper first, type your answer (optional), and click <strong>Check &amp; Show Steps</strong> to catch TNPSC shortcuts and traps.</span>
      </div>
      <div className="plab-selector-row">
        {SOLVERS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`plab-tab-btn ${selectedId === s.id ? 'active' : ''}`}
            onClick={() => switchSolver(s.id)}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="cs-formula-math">
        <FormulaBlock latex={solver.formula} />
      </div>

      <div className="plab-solver-grid">
        {solver.fields.map((f) => (
          <label key={f.key} className="cs-slider-ctrl">
            <span>{f.label}</span>
            <input
              type="number"
              step="any"
              className="plab-select"
              value={inputs[f.key] ?? ''}
              onChange={(e) => setInputs((prev) => ({ ...prev, [f.key]: e.target.value }))}
            />
          </label>
        ))}
        <label className="cs-slider-ctrl">
          <span>Your Paper Answer ({solver.unit}) — optional</span>
          <input
            type="number"
            step="any"
            placeholder="Type to verify..."
            className="plab-select"
            value={userGuess}
            onChange={(e) => setUserGuess(e.target.value)}
          />
        </label>
      </div>

      <div className="plab-solver-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={handleCheck}>
          <CheckCircle2 size={15} /> Check &amp; Show Steps
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => switchSolver(solver.id)}>
          <RotateCcw size={14} /> Reset Example
        </button>
      </div>

      {result && (
        <div className={`plab-worked-box ${result.verdict === 'correct' ? 'solver-ok' : result.verdict === 'wrong' ? 'solver-warn' : ''}`}>
          <div className="plab-worked-head">
            <HelpCircle size={15} />
            <span>
              {result.verdict === 'correct'
                ? `Spot On! Your answer ${result.guess} ${solver.unit} matches!`
                : result.verdict === 'wrong'
                ? `Close! You entered ${result.guess} — exact answer is ${result.answer.toFixed(3)} ${solver.unit}`
                : `Step-by-Step Solution: ${result.answer.toFixed(3)} ${solver.unit}`}
            </span>
          </div>
          <ol className="plab-worked-steps">
            {result.steps.map((st, idx) => (
              <li key={idx}>{st}</li>
            ))}
          </ol>
          <div className="plab-worked-ans">
            <strong>Trap to Remember:</strong> {solver.trap}
          </div>
        </div>
      )}
    </div>
  );
}
