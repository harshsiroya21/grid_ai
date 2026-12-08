import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { compareModels } from '../api/api';
import { FileCheck, CheckCircle, ShieldCheck } from 'lucide-react';

export default function Validation() {
  const { mode, modelResults } = useApp();
  const [validationState, setValidationState] = useState(null);

  useEffect(() => {
    let active = true;
    const loadValidation = async () => {
      try {
        const res = await compareModels(mode);
        if (active) {
          setValidationState({
            mode,
            olsSummary: res.data.ols_summary,
            results: res.data.results,
          });
        }
      } catch {
        if (active) {
          setValidationState(null);
        }
      }
    };
    loadValidation();
    return () => { active = false; };
  }, [mode, modelResults]);

  const olsSummary = validationState?.mode === mode ? validationState.olsSummary : null;
  const results = validationState?.mode === mode ? validationState.results : null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Validation <span className="serif-accent">Report</span>
        </h1>
        <p className="page-subtitle">Statistical analysis and model validation for academic review</p>
      </div>

      {olsSummary && (
        <div className="glass-card">
          <div className="glass-card-title">
            <FileCheck size={18} color="#10B981" />
            OLS Regression Summary (statsmodels)
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-foreground)', marginBottom: 'var(--space-xl)' }}>
            This is the full statistical report with p-values, confidence intervals, R², F-statistic, and coefficient significance.

          </p>
          <pre className="ols-summary">{olsSummary}</pre>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="glass-card">
          <div className="glass-card-title">
            <CheckCircle size={18} color="#3ECFB4" />
            Model Evaluation Summary
          </div>

          <div style={{ marginBottom: 'var(--space-xl)' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 'var(--space-lg)' }}>
              How to Interpret These Results:
            </h3>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Metric</th><th>What It Means</th><th>Good Value</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td>R² (R-squared)</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>How much variance the model explains. 1.0 = perfect fit.</td>
                    <td>&gt; 0.85</td>
                  </tr>
                  <tr>
                    <td>MAE</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>Mean Absolute Error - average ₹ difference between predicted and actual.</td>
                    <td>&lt; 10% of avg bill</td>
                  </tr>
                  <tr>
                    <td>RMSE</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>Root Mean Squared Error - penalizes large errors more than MAE.</td>
                    <td>&lt; 15% of avg bill</td>
                  </tr>
                  <tr>
                    <td>MAPE</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>Mean Absolute Percentage Error - error as a % of actual value.</td>
                    <td>&lt; 10%</td>
                  </tr>
                  <tr>
                    <td>p-value (OLS)</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>Statistical significance. If p &lt; 0.05, the feature genuinely affects the bill.</td>
                    <td>&lt; 0.05</td>
                  </tr>
                  <tr>
                    <td>F-statistic (OLS)</td>
                    <td style={{ fontFamily: 'var(--font-body)' }}>Tests if the overall model is significant. Higher = better.</td>
                    <td>Prob(F) &lt; 0.05</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: 'var(--space-lg)' }}>
              Why Trust These Results?
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-xl)' }}>
              {[
                { title: '5-Fold Cross Validation', desc: 'Data split into 5 parts. Each model trained on 4, tested on 1. Repeated 5 times. Average score shown.' },
                { title: 'Multiple Models Compared', desc: `${results.length} different algorithms competed. The best was chosen automatically by composite score.` },
                { title: 'Statistical Significance', desc: 'OLS p-values prove which features genuinely affect your bill vs random noise.' },
                { title: 'Train/Test Split', desc: '80% data for training, 20% held out for testing. Model never sees test data during training.' },
              ].map((item, i) => (
                <div key={i} className="suggestion-card low" style={{ borderLeftColor: 'var(--color-chart-1)' }}>
                  <ShieldCheck size={18} color="#10B981" style={{ flexShrink: 0 }} />
                  <div>
                    <div className="suggestion-title">{item.title}</div>
                    <div className="suggestion-desc">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!olsSummary && !results && (
        <div className="empty-state">
          <FileCheck size={64} />
          <h3 style={{ marginTop: 16 }}>No Validation Data</h3>
          <p>Run prediction first to generate the validation report.</p>
        </div>
      )}
    </div>
  );
}
