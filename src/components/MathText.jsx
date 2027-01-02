import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { normalizeMathToLatex, renderLatexToHtml } from '../utils/teacherMath';

const NAKED_LATEX_TOKEN_RE = /(\\(?:frac|dfrac|tfrac)\{[^{}]*\}\{[^{}]*\}|\\sqrt(?:\[[^\]]*\])?\{[^{}]*\}|\\text\{[^{}]*\}(?:\^\{[^{}]*\}|\^-?[0-9]+)?|\\mathrm\{[^{}]*\}(?:\^\{[^{}]*\}|\^-?[0-9]+)?|\\(?:Omega|omega|Phi|phi|varphi|theta|alpha|beta|gamma|delta|Delta|varepsilon|mu|pi|eta|rho|sigma|Sigma|tau|lambda|Lambda|le|ge|neq|approx|equiv|propto|infty|times|cdot|div|pm|mp|angle|circ|Rightarrow|Leftrightarrow|rightarrow|leftarrow))/g;

function renderTextWithNakedLatex(text, keyStart = 0) {
  const str = String(text || '');
  if (!str) return null;
  if (!str.includes('\\')) return str;
  const nodes = [];
  let last = 0;
  let k = keyStart;
  let m;
  NAKED_LATEX_TOKEN_RE.lastIndex = 0;
  while ((m = NAKED_LATEX_TOKEN_RE.exec(str)) !== null) {
    if (m.index > last) {
      nodes.push(<React.Fragment key={`t${k++}`}>{str.slice(last, m.index)}</React.Fragment>);
    }
    const html = renderLatexToHtml(m[0], false);
    if (html) {
      nodes.push(
        <span key={`n${k++}`} className="nb-katex-inline" dangerouslySetInnerHTML={{ __html: html }} />
      );
    } else {
      nodes.push(<React.Fragment key={`f${k++}`}>{m[0]}</React.Fragment>);
    }
    last = NAKED_LATEX_TOKEN_RE.lastIndex;
  }
  if (last < str.length) {
    nodes.push(<React.Fragment key={`e${k++}`}>{str.slice(last)}</React.Fragment>);
  }
  return nodes.length ? nodes : str;
}

function renderInlineSegments(text) {
  if (!text) return null;
  // Support $$...$$, \[...\], \(...\), $...$, **...**, and `...`
  const parts = [];
  const regex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(
        <React.Fragment key={key++}>
          {renderTextWithNakedLatex(text.slice(lastIdx, match.index), key * 100)}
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
        <span
          key={key++}
          className="katex-block-inline nb-inline-eq"
          dangerouslySetInnerHTML={{ __html: html || inner }}
        />
      );
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      const inner = token.slice(2, -2).trim();
      const html = renderLatexToHtml(inner, false);
      parts.push(
        <span key={key++} className="nb-katex-inline" dangerouslySetInnerHTML={{ __html: html || inner }} />
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const inner = token.slice(1, -1).trim();
      const html = renderLatexToHtml(inner, false);
      parts.push(
        <span key={key++} className="nb-katex-inline" dangerouslySetInnerHTML={{ __html: html || inner }} />
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{renderInlineSegments(token.slice(2, -2))}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++} className="inline-code">{token.slice(1, -1)}</code>);
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < text.length) {
    parts.push(
      <React.Fragment key={key++}>
        {renderTextWithNakedLatex(text.slice(lastIdx), key * 100)}
      </React.Fragment>
    );
  }
  return parts;
}

/**
 * Notebook-styled KaTeX equation block used across Formula Sheets, Flashcards,
 * Syllabus Study, Revision, and Teacher Explanations.
 */
export function FormulaBlock({ latex, label = '', allowCopy = true, compact = false }) {
  const [copied, setCopied] = useState(false);
  const normalized = normalizeMathToLatex(latex || '');
  const html = normalized ? renderLatexToHtml(normalized, true) : '';
  if (!normalized) return null;

  const handleCopy = (e) => {
    e?.stopPropagation?.();
    try {
      navigator.clipboard?.writeText(normalized);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={`nb-formula-sheet ${compact ? 'is-compact' : ''}`}>
      {(label || allowCopy) && (
        <div className="nb-formula-head">
          <span className="nb-formula-label">{label}</span>
          {allowCopy && (
            <button
              type="button"
              className="nb-formula-copy"
              onClick={handleCopy}
              title="Copy formula"
              aria-label="Copy formula"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      )}
      <div
        className="formula-katex nb-formula-body"
        dangerouslySetInnerHTML={{ __html: html || normalized }}
      />
    </div>
  );
}

export default function MathText({ text, className = '' }) {
  if (!text) return null;
  // Normalize accidental literal escaped newlines before block parsing
  const str = String(text).replace(/\\n(?![a-zA-Z])/g, '\n');
  const lines = str.split('\n');

  // Group markdown tables, code fences, display math blocks ($$...$$ / \[...\]), and paragraphs
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if ((trimmed.startsWith('$$') && !trimmed.endsWith('$$')) || (trimmed.startsWith('$$') && trimmed.length === 2)) {
      const mathLines = [trimmed.slice(2)];
      i++;
      while (i < lines.length && !lines[i].trim().includes('$$')) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        mathLines.push(lines[i].replace(/\$\$.*$/, ''));
        i++;
      }
      blocks.push({ type: 'math', content: mathLines.join('\n').trim() });
    } else if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      blocks.push({ type: 'math', content: trimmed.slice(2, -2).trim() });
      i++;
    } else if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4) {
      blocks.push({ type: 'math', content: trimmed.slice(2, -2).trim() });
      i++;
    } else if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'table', lines: tableLines });
    } else if (trimmed.startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: 'code', content: codeLines.join('\n') });
    } else if (trimmed === '') {
      i++;
    } else {
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('$$') &&
        !(lines[i].trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---'))
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'para', lines: paraLines });
    }
  }

  return (
    <div className={`math-text ${className}`}>
      {blocks.map((blk, idx) => {
        if (blk.type === 'math') {
          return <FormulaBlock key={idx} latex={blk.content} compact allowCopy={false} />;
        }
        if (blk.type === 'code') {
          return (
            <pre key={idx} className="code-block">
              <code>{blk.content}</code>
            </pre>
          );
        }
        if (blk.type === 'table') {
          const parseRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
          const headers = parseRow(blk.lines[0]);
          const bodyRows = blk.lines.slice(2).map(parseRow);
          return (
            <div key={idx} className="table-scroll">
              <table className="md-table">
                <thead>
                  <tr>{headers.map((h, hi) => <th key={hi}>{renderInlineSegments(h)}</th>)}</tr>
                </thead>
                <tbody>
                  {bodyRows.map((row, ri) => (
                    <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{renderInlineSegments(cell)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const isBullets = blk.lines.every((l) => /^\s*([-*]|\d+\.)\s+/.test(l));
        if (isBullets) {
          return (
            <ul key={idx} className="md-list">
              {blk.lines.map((l, li) => (
                <li key={li}>{renderInlineSegments(l.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="md-para">
            {blk.lines.map((l, li) => (
              <React.Fragment key={li}>
                {li > 0 && <br />}
                {renderInlineSegments(l)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
