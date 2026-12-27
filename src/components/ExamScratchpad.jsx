import React, { useState } from 'react';
import { Calculator, X, Trash2 } from 'lucide-react';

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

export default function ExamScratchpad({ open, onClose }) {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');
  const [degMode, setDegMode] = useState(true);
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');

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

  return (
    <aside className="scratchpad-drawer" aria-label="Calculator and rough scratchpad">
      <div className="scratchpad-head">
        <span className="scratchpad-title"><Calculator size={16} /> Practice Calculator &amp; Scratchpad</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close calculator">
          <X size={17} />
        </button>
      </div>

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
          rows={5}
        />
      </div>
    </aside>
  );
}
