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
  [/⁵/g, '^5'],
  [/⁶/g, '^6'],
  [/⁷/g, '^7'],
  [/⁸/g, '^8'],
  [/⁹/g, '^9'],
  [/⁻/g, '^-'],
  [/⁺/g, '^+']
];

const LATEX_CMD_RE = /\\(frac|dfrac|tfrac|sqrt|sum|int|oint|prod|lim|left|right|text|mathrm|mathbf|mathit|overline|underline|hat|vec|bar|dot|ddot|times|cdot|div|pm|mp|Omega|omega|Phi|phi|varphi|theta|alpha|beta|gamma|delta|Delta|varepsilon|epsilon|mu|pi|eta|rho|sigma|Sigma|tau|lambda|Lambda|le|ge|neq|approx|equiv|propto|infty|angle|circ|sin|cos|tan|cot|sec|csc|log|ln|exp|max|min|begin|end|Rightarrow|Leftrightarrow|rightarrow|leftarrow|to|implies|partial|nabla)\b/;

/**
 * Balances unmatched `{` / `}` braces so KaTeX never throws raw red fallback text
 * when an LLM omits or adds one trailing brace in a derivation.
 */
function balanceBraces(tex) {
  let depth = 0;
  let out = '';
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === '\\' && (tex[i + 1] === '{' || tex[i + 1] === '}')) {
      out += tex[i] + tex[i + 1];
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
      out += ch;
    } else if (ch === '}') {
      if (depth > 0) {
        depth--;
        out += ch;
      }
      // silently drop stray closing brace
    } else {
      out += ch;
    }
  }
  if (depth > 0) out += '}'.repeat(depth);
  return out;
}

/**
 * Detects whether a prose snippet contains naked LaTeX commands without `$` delimiters.
 */
export function containsNakedLatex(str) {
  if (!str) return false;
  return LATEX_CMD_RE.test(str);
}

/**
 * Converts plain Unicode textbook math strings, JSON-escaped LaTeX (`\\frac`),
 * literal `\n` inside derivations, `\[...\]` / `\(...\)`, and multi-line derivations
 * into crisp KaTeX LaTeX with notebook-quality alignment.
 */
export function normalizeMathToLatex(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return '';

  // Strip surrounding $$...$$, \[...\], \(...\), or $...$
  if (s.startsWith('$$') && s.endsWith('$$')) s = s.slice(2, -2).trim();
  else if (s.startsWith('\\[') && s.endsWith('\\]')) s = s.slice(2, -2).trim();
  else if (s.startsWith('\\(') && s.endsWith('\\)')) s = s.slice(2, -2).trim();
  else if (s.startsWith('$') && s.endsWith('$')) s = s.slice(1, -1).trim();

  // Fix JSON double-escaped LaTeX commands (e.g., \\frac -> \frac, \\text -> \text)
  // while preserving row breaks `\\` followed by whitespace/newline in aligned/matrix envs
  s = s.replace(/\\\\([a-zA-Z]+)/g, '\\$1');
  // Fix accidental literal `\n` string outside \neq / \nabla / \nu
  s = s.replace(/\\n(?![a-zA-Z])/g, '\n');
  // Fix accidentally eaten commands like `\t` + `imes` -> `\times`, `\r` + `ight` -> `\right`
  s = s.replace(/\t(imes|heta|ext|o|au)\b/g, '\\t$1');
  s = s.replace(/\r(ight|ho|angle)\b/g, '\\r$1');
  s = s.replace(/\f(rac|orall)\b/g, '\\f$1');

  // Fix dangling `\frac` spacing like `\frac 1 2` is ok, keep valid commands intact
  const alreadyLatex = LATEX_CMD_RE.test(s);

  // Convert √(...) or √x even in mixed strings
  s = s.replace(/√\s*\(([^()]+)\)/g, '\\sqrt{$1}');
  s = s.replace(/√\s*([A-Za-z0-9]+)/g, '\\sqrt{$1}');

  // Normalize Unicode math symbols & super/subscripts
  // First collapse multi-char Unicode superscripts like ⁻³ -> ^{-3}
  const supChars = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]{2,}/g, (m) => `^{${m.split('').map((c) => supChars[c]).join('')}}`);
  for (const [re, rep] of UNICODE_TO_TEX) {
    s = s.replace(re, rep);
  }
  // Collapse multi-char `^-3` if produced earlier
  s = s.replace(/\^-([0-9]+)/g, '^{-$1}');

  // Fix multi-line derivation equations (lines separated by \n without an explicit environment)
  if (!/\\begin\{/.test(s) && s.includes('\n')) {
    const eqLines = s
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (eqLines.length > 1) {
      const alignedRows = eqLines.map((ln) => {
        if (ln.includes('&')) return ln;
        const eqIdx = ln.indexOf('=');
        if (eqIdx > 0 && eqIdx < ln.length - 1 && !ln.slice(0, eqIdx).includes('=>')) {
          return `${ln.slice(0, eqIdx).trim()} &= ${ln.slice(eqIdx + 1).trim()}`;
        }
        return `&${ln}`;
      });
      s = `\\begin{aligned}${alignedRows.join(' \\\\ ')}\\end{aligned}`;
    } else {
      s = eqLines[0] || '';
    }
  }

  // Clean dangling backslashes at end of string
  s = s.replace(/\\+\s*$/, '').trim();

  if (!alreadyLatex) {
    // Convert simple variable subscripts like N_s or V_rms -> N_{s}, V_{rms}
    s = s.replace(/([A-Za-z])_([A-Za-z0-9]{2,})/g, '$1_{$2}');
    // Convert plain simple fractions like (120f)/(P) or 120f/P when no spaces inside parts
    s = s.replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\frac{$1}{$2}');
    s = s.replace(/\b([0-9]*[A-Za-z\\{}^_]+)\s*\/\s*([0-9]*[A-Za-z\\{}^_]+)\b/g, (m, a, b) => {
      if (
        /^(rev|min|sec|rad|km|hr|h|m|cm|mm|kg|g|W|kW|MW|AC|DC|RMS|rms|avg|and|or|per)$/i.test(a) &&
        /^(min|sec|s|hr|h|m|cm|mm|DC|AC|Hz|m²|m2)$/i.test(b)
      ) {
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

  return balanceBraces(s).trim();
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

const NAKED_INLINE_TEX_RE = /(\\(?:frac|dfrac|tfrac)\{[^{}]*\}\{[^{}]*\}|\\sqrt(?:\[[^\]]*\])?\{[^{}]*\}|\\text\{[^{}]*\}(?:\^\{[^{}]*\}|\^-?[0-9]+)?|\\mathrm\{[^{}]*\}(?:\^\{[^{}]*\}|\^-?[0-9]+)?|\\(?:Omega|omega|Phi|phi|varphi|theta|alpha|beta|gamma|delta|Delta|varepsilon|mu|pi|eta|rho|sigma|Sigma|tau|lambda|Lambda|le|ge|neq|approx|equiv|propto|infty|times|cdot|div|pm|mp|angle|circ|Rightarrow|Leftrightarrow|rightarrow|leftarrow))/g;

function renderPlainWithNakedTex(segment, baseKey) {
  if (!segment || !segment.includes('\\')) return segment;
  const out = [];
  let last = 0;
  let k = baseKey;
  let m;
  NAKED_INLINE_TEX_RE.lastIndex = 0;
  while ((m = NAKED_INLINE_TEX_RE.exec(segment)) !== null) {
    if (m.index > last) {
      out.push(<React.Fragment key={`p${k++}`}>{segment.slice(last, m.index)}</React.Fragment>);
    }
    const html = renderLatexToHtml(m[0], false);
    if (html) {
      out.push(<span key={`x${k++}`} className="tchr-katex-inline" dangerouslySetInnerHTML={{ __html: html }} />);
    } else {
      out.push(<React.Fragment key={`f${k++}`}>{m[0]}</React.Fragment>);
    }
    last = NAKED_INLINE_TEX_RE.lastIndex;
  }
  if (last < segment.length) {
    out.push(<React.Fragment key={`e${k++}`}>{segment.slice(last)}</React.Fragment>);
  }
  return out.length ? out : segment;
}

/**
 * Clean inline math + bold text renderer for prose paragraphs, tables, steps, and chips.
 * Supports $$...$$, \[...\], \(...\), $...$, **bold**, `code`, and naked LaTeX tokens.
 */
export function MathInline({ text, className = '' }) {
  const str = String(text ?? '');
  if (!str) return null;

  const nodes = useMemo(() => {
    const cleaned = str.replace(/\\n(?![a-zA-Z])/g, '\n');
    const parts = [];
    const regex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\*\*[^*]+\*\*|`[^`]+`)/g;
    let lastIdx = 0;
    let match;
    let key = 0;

    while ((match = regex.exec(cleaned)) !== null) {
      if (match.index > lastIdx) {
        parts.push(
          <React.Fragment key={key++}>
            {renderPlainWithNakedTex(cleaned.slice(lastIdx, match.index), key * 100)}
          </React.Fragment>
        );
      }
      const token = match[0];
      if (
        (token.startsWith('$$') && token.endsWith('$$')) ||
        (token.startsWith('\\[') && token.endsWith('\\]'))
      ) {
        const inner = token.slice(2, -2).trim();
        const html = renderLatexToHtml(inner, true);
        parts.push(
          html ? (
            <span
              key={key++}
              className="tchr-katex-inline-block"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <span key={key++} className="tchr-math-fallback">{inner}</span>
          )
        );
      } else if (
        (token.startsWith('$') && token.endsWith('$')) ||
        (token.startsWith('\\(') && token.endsWith('\\)'))
      ) {
        const raw = token.startsWith('\\(') ? token.slice(2, -2).trim() : token.slice(1, -1).trim();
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

    if (lastIdx < cleaned.length) {
      parts.push(
        <React.Fragment key={key++}>
          {renderPlainWithNakedTex(cleaned.slice(lastIdx), key * 100)}
        </React.Fragment>
      );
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
  const normalized = useMemo(() => {
    if (!raw || raw === '—' || raw === '-') return '';
    return raw.replace(/\\\\([a-zA-Z]+)/g, '\\$1').replace(/^\$|\$$/g, '').trim();
  }, [raw]);

  const hasTexOrExp = Boolean(normalized && /\\[a-zA-Z]+|\^|_|\{|\}/.test(normalized));
  const html = useMemo(() => {
    if (!hasTexOrExp) return '';
    let tex = normalized;
    if (!/\\(text|mathrm|operatorname)\s*\{/.test(tex) && !/\\(Omega|mu|pi|phi|theta|omega|alpha|beta|Delta)/.test(tex)) {
      tex = tex.replace(/\b([A-Za-z]{2,})\b/g, '\\mathrm{$1}');
    }
    return renderLatexToHtml(tex, false);
  }, [normalized, hasTexOrExp]);

  if (!raw || raw === '—' || raw === '-') return <span>—</span>;
  if (hasTexOrExp && html) {
    return <span className="tchr-unit-katex" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  // Safe readable Unicode fallback if KaTeX wasn't needed or failed
  const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '⁺' };
  const pretty = normalized
    .replace(/\\(?:text|mathrm|operatorname)\s*\{([^{}]+)\}/g, '$1')
    .replace(/\^\{([0-9+-]+)\}/g, (_, e) => e.split('').map((c) => supMap[c] || c).join(''))
    .replace(/\^(-?[0-9]+)/g, (_, e) => e.split('').map((c) => supMap[c] || c).join(''))
    .replace(/\\Omega\b/g, 'Ω')
    .replace(/\\mu\b/g, 'µ');
  return <span className="tchr-unit-plain">{pretty}</span>;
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
