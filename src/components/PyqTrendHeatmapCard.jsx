import React from 'react';
import { Link } from 'react-router-dom';
import { Flame, Sparkles, TrendingUp } from 'lucide-react';

export default function PyqTrendHeatmapCard({ heatmap }) {
  if (!heatmap || !heatmap.rows?.length) return null;
  const { years, rows, maxCellCount, topRepeatedTopics, adaptiveBoosters } = heatmap;

  const cellOpacity = (count) => {
    if (!count) return 0;
    return Math.min(1, 0.16 + (count / Math.max(1, maxCellCount)) * 0.84);
  };

  return (
    <section className="panel-card trend-heatmap-card mt-24">
      <div className="section-title-bar" style={{ marginBottom: 12 }}>
        <div>
          <h2><Flame size={19} /> Topic Repeat-Frequency &amp; Exam Trend Heatmap</h2>
          <p className="muted-text small">
            Live analysis of all 7 Drive PYQ booklets (2022–2026) mapped to TNPSC Code 400 Units I–X alongside your current accuracy.
          </p>
        </div>
        <Link to="/pyq-bank?tab=all" className="btn btn-secondary btn-sm">
          Explore PYQ Bank
        </Link>
      </div>

      {/* Adaptive Top 3 Score-Booster Topics Today */}
      {adaptiveBoosters?.length > 0 && (
        <div className="booster-strip">
          <div className="booster-head">
            <Sparkles size={15} /> <strong>Top 3 Adaptive Score-Booster Topics Today</strong>
          </div>
          <div className="booster-grid">
            {adaptiveBoosters.map((t, idx) => (
              <Link
                key={t.slug}
                to={`/topic/${t.slug}#section-pyqs`}
                className="booster-tile"
              >
                <div className="booster-tile-top">
                  <span className="badge badge-blue">#{idx + 1} · Unit {t.unitNumber}</span>
                  <span className="badge badge-amber">{t.count} PYQs</span>
                </div>
                <strong className="booster-title">{t.title}</strong>
                <div className="muted-text small">
                  {t.accuracyPct === null
                    ? 'Not attempted yet — high ROI!'
                    : `Your accuracy: ${t.accuracyPct}% (${t.correct}/${t.attempted})`}
                  {t.repeatedHits > 0 ? ` · ${t.repeatedHits} repeat hits` : ''}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Unit x Year Frequency Heatmap */}
      <div className="table-scroll heatmap-table-wrap">
        <table className="heatmap-table">
          <thead>
            <tr>
              <th>Unit</th>
              {years.map((y) => (
                <th key={y}>{y}</th>
              ))}
              <th>Total</th>
              <th>Acc</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const acc = r.attemptedDrive > 0
                ? Math.round((r.correctDrive / r.attemptedDrive) * 100)
                : r.accuracyPct;
              return (
                <tr key={r.unitNumber}>
                  <td className="hm-unit-cell">
                    <Link to={`/unit/${r.unitNumber}?tab=drive`}>
                      <strong>U{r.romanNumeral}</strong>
                      <span className="hm-unit-name">{r.title}</span>
                    </Link>
                  </td>
                  {years.map((y) => {
                    const cnt = r.countsByYear[y] || 0;
                    const op = cellOpacity(cnt);
                    return (
                      <td key={y} className="hm-num-cell">
                        <span
                          className="hm-heat-pill"
                          style={cnt ? { backgroundColor: `rgba(37, 99, 235, ${op.toFixed(2)})`, color: op > 0.52 ? '#fff' : 'var(--text)' } : undefined}
                        >
                          {cnt || '—'}
                        </span>
                      </td>
                    );
                  })}
                  <td className="hm-total-cell"><strong>{r.totalDrive}</strong></td>
                  <td className="hm-acc-cell">
                    {acc === null || acc === undefined ? (
                      <span className="muted-text">—</span>
                    ) : (
                      <span className={`badge ${acc >= 75 ? 'badge-green' : acc >= 50 ? 'badge-amber' : 'badge-red'}`}>
                        {acc}%
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Top Repeated Topics */}
      {topRepeatedTopics?.length > 0 && (
        <div className="hm-top-topics">
          <div className="booster-head" style={{ marginBottom: 8 }}>
            <TrendingUp size={14} /> <strong>Most Frequently Tested Syllabus Topics</strong>
          </div>
          <div className="hm-topic-chips">
            {topRepeatedTopics.map((t) => (
              <Link key={t.slug} to={`/topic/${t.slug}#section-pyqs`} className="hm-topic-chip">
                <span>U{t.unitNumber}: {t.title}</span>
                <strong>{t.count}</strong>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
