import React from 'react';
import { Award, Target, TrendingUp } from 'lucide-react';
import { CODE_400_CUTOFF_BANDS, computePredictedScore300 } from '../utils/pyqAnalytics';

export default function PredictedCutoffCard({ attempt }) {
  const { predicted300, rawScore300, isFullMock, pct, verdict } = computePredictedScore300(attempt);

  return (
    <div className="panel-card mt-24 cutoff-predictor-card">
      <div className="section-title-bar" style={{ marginBottom: 12 }}>
        <h3>
          <Award size={18} /> Predicted TNPSC Code 400 Score (Out of 300 Marks)
        </h3>
        <span className={`badge ${predicted300 >= 225 ? 'badge-green' : predicted300 >= 205 ? 'badge-blue' : predicted300 >= 175 ? 'badge-amber' : 'badge-red'}`}>
          {verdict}
        </span>
      </div>

      <div className="cutoff-hero-row">
        <div className="cutoff-score-box">
          <div className="cutoff-score-num">{predicted300} <span>/ 300</span></div>
          <div className="muted-text small">
            {isFullMock
              ? `Actual Paper Score: ${rawScore300} / 300 (${pct}%)`
              : `Projected from ${attempt.totalQuestions}-Q test (${pct}% net accuracy × 300 marks)`}
          </div>
        </div>
        <div className="cutoff-meter-wrap">
          <div className="cutoff-meter-track">
            <div
              className="cutoff-meter-fill"
              style={{ width: `${Math.min(100, Math.round((predicted300 / 300) * 100))}%` }}
            />
            <div className="cutoff-marker" style={{ left: '68.3%' }} title="205 marks (BC indicative)" />
            <div className="cutoff-marker is-oc" style={{ left: '75%' }} title="225 marks (OC strong zone)" />
          </div>
          <div className="cutoff-meter-labels">
            <span>0</span>
            <span>175</span>
            <span>205</span>
            <span>225</span>
            <span>300</span>
          </div>
        </div>
      </div>

      <div className="cutoff-bands-grid">
        {CODE_400_CUTOFF_BANDS.map((band) => {
          const cleared = predicted300 >= band.min;
          const diff = predicted300 - band.min;
          return (
            <div key={band.key} className={`cutoff-band-tile ${cleared ? 'is-cleared' : 'is-gap'}`}>
              <div className="cutoff-band-top">
                <strong>{band.label}</strong>
                <span className={`badge ${cleared ? 'badge-green' : 'badge-amber'}`}>
                  {cleared ? `+${diff}` : diff}
                </span>
              </div>
              <div className="muted-text small">Indicative: {band.range} / 300</div>
            </div>
          );
        })}
      </div>

      <p className="muted-text small" style={{ marginTop: 10 }}>
        <Target size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        Indicative guidance bands based on historical TNPSC/TNEB AE technical marking (200 Qs × 1.5 = 300 marks). Actual cut-offs vary by vacancy count &amp; normalization.
        <TrendingUp size={12} style={{ verticalAlign: 'middle', marginLeft: 6 }} />
      </p>
    </div>
  );
}
