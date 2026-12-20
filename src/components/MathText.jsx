import React from 'react';
import katex from 'katex';

function renderKatexToHtml(tex, displayMode = false) {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false
    });
  } catch {
    return tex;
  }
}

function renderInlineSegments(text) {
  if (!text) return null;
  // Split by $$...$$, $...$, **...**, `...`
  const parts = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(<span key={key++}>{text.slice(lastIdx, match.index)}</span>);
    }
    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      const html = renderKatexToHtml(token.slice(2, -2).trim(), true);
      parts.push(<span key={key++} className="katex-block-inline" dangerouslySetInnerHTML={{ __html: html }} />);
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const html = renderKatexToHtml(token.slice(1, -1).trim(), false);
      parts.push(<span key={key++} dangerouslySetInnerHTML={{ __html: html }} />);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{renderInlineSegments(token.slice(2, -2))}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++} className="inline-code">{token.slice(1, -1)}</code>);
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < text.length) {
    parts.push(<span key={key++}>{text.slice(lastIdx)}</span>);
  }
  return parts;
}

export function FormulaBlock({ latex }) {
  const html = renderKatexToHtml(latex || '', true);
  return <div className="formula-katex" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function MathText({ text, className = '' }) {
  if (!text) return null;
  const str = String(text);
  const lines = str.split('\n');

  // Group simple markdown tables and paragraphs
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'table', lines: tableLines });
    } else if (line.trim().startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: 'code', content: codeLines.join('\n') });
    } else if (line.trim() === '') {
      i++;
    } else {
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('```') &&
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
        if (blk.type === 'code') {
          return (
            <pre key={idx} className="code-block">
              <code>{blk.content}</code>
            </pre>
          );
        }
        if (blk.type === 'table') {
          const parseRow = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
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
        // Check if list items
        const isBullets = blk.lines.every(l => /^\s*([-*]|\d+\.)\s+/.test(l));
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
