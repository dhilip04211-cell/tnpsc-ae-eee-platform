import React, { useMemo, useState } from 'react';
import katex from 'katex';
import { Check, Copy } from 'lucide-react';

const UNICODE_TO_TEX = [
  [/≤/g, '\\le '],
  [/≥/g, '\\ge '],
  [/≠/g, '\\neq '],
  [/≈/g, '\\approx '],
  [/≡/g, '\\equiv '],
  [/∝/g, '\\propto '],
  [/∞/g, '\\infty '],
  [/±/g, '\\pm '],
  [/∓/g, '\\mp '],
  [/×/g, '\\times '],
  [/÷/g, '\\div '],
  [/·/g, '\\cdot '],
  [/−/g, '-'],
  [/⇒/g, '\\Rightarrow '],
  [/⇔/g, '\\Leftrightarrow '],
  [/→/g, '\\rightarrow '],
  [/←/g, '\\leftarrow '],
  [/∠/g, '\\angle '],
  [/°/g, '^\\circ '],
  [/Ω/g, '\\Omega '],
  [/ω/g, '\\omega '],
  [/Φ/g, '\\Phi '],
  [/φ/g, '\\phi '],
  [/ϕ/g, '\\phi '],
  [/θ/g, '\\theta '],
  [/α/g, '\\alpha '],
  [/β/g, '\\beta '],
  [/γ/g, '\\gamma '],
  [/δ/g, '\\delta '],
  [/Δ/g, '\\Delta '],
  [/ε/g, '\\varepsilon '],
  [/η/g, '\\eta '],
  [/λ/g, '\\lambda '],
  [/μ/g, '\\mu '],
  [/π/g, '\\pi '],
  [/ρ/g, '\\rho '],
  [/σ/g, '\\sigma '],
  [/τ/g, '\\tau '],
  [/Σ/g, '\\sum '],
  [/∫/g, '\\int '],
  [/∂/g, '\\partial '],
  [/₀/g, '_0'],
  [/₁/g, '_1'],
  [/₂/g, '_2'],
  [/₃/g, '_3'],
  [/₄/g, '_4'],
  [/₅/g, '_5'],
  [/₆/g, '_6'],
  [/₇/g, '_7'],
  [/₈/g, '_8'],
  [/₉/g, '_9'],
  [/⁰/g, '^0'],
  [/¹/g, '^1'],
  [/²/g, '^2'],
  [/³/g, '^3'],
  [/⁴/g, '^4'],
  [/⁻/g, '^-']
];

/**
 * Converts plain Unicode textbook math strings (like legacy saved formulas:
 * `N_s = 120f/P`, `Z = √(R² + X²)`, `Φ = B·A`) into clean KaTeX LaTeX.
 * Leaves genuine LaTeX (containing backslashes like \frac or \sqrt) untouched.
 */
export function normalizeMathToLatex(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';

  // Strip surrounding $$...$$ or $...$
  if (s.startsWith('$$') && s.endsWith('$$')) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith('$') && s.endsWith('$')) {
    s = s.slice(1, -1).trim();
  }

  // Normalize unescaped doubled backslashes from JSON-like output only if clearly doubled command
  s = s.replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  const alreadyLatex = /\\(frac|sqrt|sum|int|left|right|text|mathrm|mathbf|overline|hat|vec|bar|times|cdot|Omega|Phi|phi|omega|theta|alpha|beta|gamma|delta|Delta|mu|pi|eta|rho|sigma|tau|le|ge|neq|approx|propto|angle|circ)\b/.test(s);

  // Convert √(...) or √x even in mixed strings
  s = s.replace(/√\s*\(([^()]+)\)/g, '\\sqrt{$1}');
  s = s.replace(/√\s*([A-Za-z0-9]+)/g, '\\sqrt{$1}');

  for (const [re, rep] of UNICODE_TO_TEX) {
    s = s.replace(re, rep);
  }

  if (!alreadyLatex) {
    // Convert simple variable subscripts like N_s or V_rms -> N_{s}, V_{rms}
    s = s.replace(/([A-Za-z])_([A-Za-z0-9]{2,})/g, '$1_{$2}');
    // Convert plain simple fractions like (120f)/(P) or 120f/P when no spaces inside parts
    s = s.replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\frac{$1}{$2}');
    s = s.replace(/\b([0-9]*[A-Za-z\\{}^_]+)\s*\/\s*([0-9]*[A-Za-z\\{}^_]+)\b/g, (m, a, b) => {
      // Avoid breaking units like rev/min or km/h or text words like AC/DC
      if (/^(rev|min|sec|rad|km|hr|h|m|cm|mm|kg|g|W|kW|MW|AC|DC|RMS|rms|avg|and|or|per)$/i.test(a) &&
          /^(min|sec|s|hr|h|m|cm|mm|DC|AC|Hz|m²|m2)$/i.test(b)) {
        return `${a}/${b}`;
      }
      if (/^[A-Za-z]{4,}$/.test(a) && /^[A-Za-z]{4,}$/.test(b)) {
        return m;
      }
      return `\\frac{${a}}{${b}}`;
    });
    // Render common trig/log functions upright in textbook style
    s = s.replace(/(?<!\\)\b(sin|cos|tan|cot|sec|csc|log|ln|max|min)\b/g, '\\$1');
  }

  return s.trim();
}

export function renderLatexToHtml(latex, displayMode = false) {
  const tex = normalizeMathToLatex(latex);
  if (!tex) return '';
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'html'
    });
  } catch {
    return '';
  }
}

/**
 * Clean inline math + bold text renderer for prose paragraphs, tables, steps, and chips.
 * Supports $$...$$, $...$, **bold**, and `code`.
 */
export function MathInline({ text, className = '' }) {
  const str = String(text ?? '');
  if (!str) return null;

  const nodes = useMemo(() => {
    const parts = [];
    const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIdx = 0;
    let match;
    let key = 0;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        parts.push(<React.Fragment key={key++}>{str.slice(lastIdx, match.index)}</React.Fragment>);
      }
      const token = match[0];
      if (token.startsWith('$$') && token.endsWith('$$')) {
        const html = renderLatexToHtml(token.slice(2, -2).trim(), true);
        parts.push(
          html ? (
            <span
              key={key++}
              className="tchr-katex-inline-block"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <span key={key++} className="tchr-math-fallback">{token.slice(2, -2).trim()}</span>
          )
        );
      } else if (token.startsWith('$') && token.endsWith('$')) {
        const raw = token.slice(1, -1).trim();
        const html = renderLatexToHtml(raw, false);
        parts.push(
          html ? (
            <span
              key={key++}
              className="tchr-katex-inline"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <span key={key++} className="tchr-math-fallback">{raw}</span>
          )
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(<strong key={key++}><MathInline text={token.slice(2, -2)} /></strong>);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(<span key={key++} className="tchr-inline-term">{token.slice(1, -1)}</span>);
      }
      lastIdx = regex.lastIndex;
    }

    if (lastIdx < str.length) {
      parts.push(<React.Fragment key={key++}>{str.slice(lastIdx)}</React.Fragment>);
    }
    return parts;
  }, [str]);

  if (className) {
    return <span className={className}>{nodes}</span>;
  }
  return <>{nodes}</>;
}

/**
 * Renders a single math symbol nicely in KaTeX for variable legend tables.
 */
export function MathSymbol({ symbol }) {
  const clean = String(symbol ?? '').trim();
  const html = useMemo(() => renderLatexToHtml(clean, false), [clean]);
  if (!clean) return null;
  if (!html) return <span className="tchr-sym-fallback">{clean}</span>;
  return <span className="tchr-sym-katex" dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * Renders SI unit values cleanly whether the model returned plain text ("rpm", "Hz", "Ω"),
 * Unicode superscripts ("cm⁻³"), inline "$...$", or raw LaTeX ("\text{cm}^{-3}", "\Omega").
 */
export function MathUnit({ unit }) {
  const raw = String(unit ?? '').trim();
  const hasTexOrExp = Boolean(raw && raw !== '—' && raw !== '-' && !raw.includes('$') && /\\[a-zA-Z]+|\^|_|\{|\}/.test(raw));
  const html = useMemo(() => {
    if (!hasTexOrExp) return '';
    let tex = raw.replace(/\\\\([a-zA-Z]+)/g, '\\$1');
    if (!/\\(text|mathrm|operatorname)\s*\{/.test(tex) && !/\\(Omega|mu|pi|phi|theta|omega|alpha|beta|Delta)/.test(tex)) {
      tex = tex.replace(/\b([A-Za-z]{2,})\b/g, '\\mathrm{$1}');
    }
    return renderLatexToHtml(tex, false);
  }, [raw, hasTexOrExp]);

  if (!raw || raw === '—' || raw === '-') return <span>—</span>;
  if (raw.includes('$')) {
    return <MathInline text={raw} className="tchr-unit-inline" />;
  }
  if (hasTexOrExp && html) {
    return <span className="tchr-unit-katex" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span className="tchr-unit-plain">{raw}</span>;
}

/**
 * Textbook-grade equation plate:
 * Crisp paper-like contrast, authentic KaTeX serif math font, optional equation number, copy button.
 */
export function TextbookFormulaBlock({
  latex,
  label = '',
  eqNumber = null,
  compact = false,
  allowCopy = true
}) {
  const [copied, setCopied] = useState(false);
  const normalized = useMemo(() => normalizeMathToLatex(latex), [latex]);
  const html = useMemo(() => renderLatexToHtml(normalized, true), [normalized]);

  if (!normalized) return null;

  const handleCopy = () => {
    try {
      navigator.clipboard?.writeText(normalized);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={`tchr-eq-plate ${compact ? 'is-compact' : ''}`}>
      {(label || allowCopy) && (
        <div className="tchr-eq-plate-head">
          {label ? <span className="tchr-eq-label">{label}</span> : <span />}
          {allowCopy && (
            <button
              type="button"
              className="tchr-eq-copy"
              onClick={handleCopy}
              title="Copy formula (LaTeX)"
              aria-label="Copy formula"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      )}
      <div className="tchr-eq-body">
        <div className="tchr-eq-scroll">
          {html ? (
            <div className="tchr-katex-display" dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <span className="tchr-eq-fallback">{String(latex || '')}</span>
          )}
        </div>
        {eqNumber !== null && eqNumber !== undefined && (
          <span className="tchr-eq-num">({eqNumber})</span>
        )}
      </div>
    </div>
  );
}
