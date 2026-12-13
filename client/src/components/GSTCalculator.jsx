import { useState, useCallback } from 'react';
import './Calculators.css';

const GST_RATES = [0, 5, 12, 18, 28];
const AMOUNT_PRESETS = [10000, 50000, 100000, 500000];

const DEFAULT_STATE = {
  amount: '100000',
  gstRate: 18,
  calcType: 'exclusive',
  supplyMode: 'intrastate' // 'intrastate' | 'interstate'
};

function formatINR(value) {
  if (value === null || value === undefined || isNaN(value)) return '—';
  return '₹' + Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function computeGST({ amount, gstRate, calcType }) {
  const raw = parseFloat(amount);
  if (!amount || isNaN(raw) || raw <= 0) return null;

  let taxableAmount, totalGST, totalAmount;

  if (calcType === 'exclusive') {
    taxableAmount = raw;
    totalGST = (raw * gstRate) / 100;
    totalAmount = raw + totalGST;
  } else {
    taxableAmount = (raw * 100) / (100 + gstRate);
    totalGST = raw - taxableAmount;
    totalAmount = raw;
  }

  const cgst = totalGST / 2;
  const sgst = totalGST / 2;
  const taxableShare = totalAmount > 0 ? (taxableAmount / totalAmount) * 100 : 100;
  const gstShare = totalAmount > 0 ? (totalGST / totalAmount) * 100 : 0;

  return { taxableAmount, cgst, sgst, totalGST, totalAmount, taxableShare, gstShare };
}

export default function GSTCalculator() {
  const [state, setState] = useState(DEFAULT_STATE);
  const result = computeGST(state);

  const setField = useCallback((key, value) => {
    setState(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleReset = () => setState({ amount: '', gstRate: 18, calcType: 'exclusive', supplyMode: 'intrastate' });

  return (
    <section id="gst-calculator" className="section calc-section">
      <div className="container">
        <div className="calc-wrapper">
          <div className="calc-header">
            <span className="section-tag">FINANCIAL WORKSTATION / GST CALCULATOR</span>
            <h2 className="section-heading">
              GST Calculator — Instant Tax Estimates
            </h2>
            <p className="section-lead">
              Compute GST-inclusive or GST-exclusive invoice figures with instant CGST, SGST, IGST, and taxable principal proportions.
            </p>
          </div>

          <div className="calc-grid">
            <div className="calc-input-panel">
              <div className="calc-panel-header">
                <p className="calc-panel-title">01 / Transaction Parameters</p>
                <span className="calc-cap-hint">Indian Rupee (₹)</span>
              </div>

              <div className="calc-field-group">
                <label className="calc-label" htmlFor="gst-amount-input">Transaction Amount (₹)</label>
                <div className="calc-input-prefix">
                  <span>₹</span>
                  <input
                    id="gst-amount-input"
                    type="number"
                    className="calc-input"
                    placeholder="0.00"
                    min="0"
                    value={state.amount}
                    onChange={e => setField('amount', e.target.value)}
                  />
                </div>
                <div className="calc-presets-row">
                  {AMOUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="calc-preset-chip"
                      onClick={() => setField('amount', String(preset))}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="calc-field-group">
                <label className="calc-label">Applicable GST Slab</label>
                <div className="rate-chips">
                  {GST_RATES.map(rate => (
                    <button
                      key={rate}
                      type="button"
                      className={`rate-chip${state.gstRate === rate ? ' active' : ''}`}
                      onClick={() => setField('gstRate', rate)}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="calc-field-group">
                <label className="calc-label">Calculation Mode</label>
                <div className="calc-toggle">
                  <button
                    type="button"
                    className={`calc-toggle-btn${state.calcType === 'exclusive' ? ' active' : ''}`}
                    onClick={() => setField('calcType', 'exclusive')}
                  >
                    Exclusive (Add GST)
                  </button>
                  <button
                    type="button"
                    className={`calc-toggle-btn${state.calcType === 'inclusive' ? ' active' : ''}`}
                    onClick={() => setField('calcType', 'inclusive')}
                  >
                    Inclusive (GST Included)
                  </button>
                </div>
                <div className="calc-info-note" style={{ marginTop: '0.6rem' }}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }}>
                    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
                  </svg>
                  <span>
                    {state.calcType === 'exclusive'
                      ? 'GST will be calculated on top of the entered taxable base amount.'
                      : 'Entered invoice total already includes GST — extracting base value & tax split.'}
                  </span>
                </div>
              </div>

              <div className="calc-field-group">
                <label className="calc-label">Supply Jurisdiction</label>
                <div className="calc-toggle">
                  <button
                    type="button"
                    className={`calc-toggle-btn${state.supplyMode === 'intrastate' ? ' active' : ''}`}
                    onClick={() => setField('supplyMode', 'intrastate')}
                  >
                    Intra-State (CGST + SGST)
                  </button>
                  <button
                    type="button"
                    className={`calc-toggle-btn${state.supplyMode === 'interstate' ? ' active' : ''}`}
                    onClick={() => setField('supplyMode', 'interstate')}
                  >
                    Inter-State (IGST)
                  </button>
                </div>
              </div>

              <button type="button" className="calc-reset-btn" onClick={handleReset}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Clear Amount
              </button>
            </div>

            <div className="calc-result-panel">
              <div className="calc-result-card">
                <p className="calc-result-card-title">
                  Tax Breakdown — GST @ {state.gstRate}% ({state.calcType === 'exclusive' ? 'Exclusive' : 'Inclusive'})
                </p>

                {result ? (
                  <>
                    <div className="calc-visual-bar" aria-hidden="true">
                      <div className="calc-bar-seg-principal" style={{ width: `${result.taxableShare}%` }} />
                      <div className="calc-bar-seg-tax" style={{ width: `${result.gstShare}%` }} />
                    </div>
                    <div className="calc-visual-legend">
                      <span className="calc-legend-item">
                        <span className="calc-legend-dot" style={{ background: '#8CC4A1' }} />
                        Taxable Value ({result.taxableShare.toFixed(1)}%)
                      </span>
                      <span className="calc-legend-item">
                        <span className="calc-legend-dot" style={{ background: '#C5A253' }} />
                        GST Component ({result.gstShare.toFixed(1)}%)
                      </span>
                    </div>

                    <div className="result-row">
                      <span className="result-row-label">
                        {state.calcType === 'inclusive' ? 'Taxable Amount (excl. GST)' : 'Original Taxable Amount'}
                      </span>
                      <span className="result-row-value">{formatINR(result.taxableAmount)}</span>
                    </div>

                    {state.supplyMode === 'intrastate' ? (
                      <>
                        <div className="result-row">
                          <span className="result-row-label">CGST ({state.gstRate / 2}%)</span>
                          <span className="result-row-value">{formatINR(result.cgst)}</span>
                        </div>

                        <div className="result-row">
                          <span className="result-row-label">SGST ({state.gstRate / 2}%)</span>
                          <span className="result-row-value">{formatINR(result.sgst)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="result-row">
                        <span className="result-row-label">IGST ({state.gstRate}%)</span>
                        <span className="result-row-value">{formatINR(result.totalGST)}</span>
                      </div>
                    )}

                    <div className="result-row tax">
                      <span className="result-row-label">Total GST Amount</span>
                      <span className="result-row-value">{formatINR(result.totalGST)}</span>
                    </div>

                    <div className="result-row total">
                      <span className="result-row-label">
                        {state.calcType === 'inclusive' ? 'Invoice Value (incl. GST)' : 'Final Payable Amount'}
                      </span>
                      <span className="result-row-value">{formatINR(result.totalAmount)}</span>
                    </div>

                    {state.gstRate === 0 && (
                      <p style={{ marginTop: '1rem', fontSize: '0.78rem', color: 'var(--text-inverse-muted)', textAlign: 'center' }}>
                        GST @ 0% — exempt or zero-rated transaction.
                      </p>
                    )}
                  </>
                ) : (
                  <div className="calc-empty-state">
                    <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <path d="M9 9h6M9 12h6M9 15h4" />
                    </svg>
                    <p>Enter a transaction amount or choose a preset to see the tax breakdown.</p>
                  </div>
                )}
              </div>

              <div className="calc-disclaimer">
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>
                  This calculator provides estimates only. CGST and SGST apply for intra-state
                  transactions; IGST applies for inter-state. Consult a FINAXIS advisor for
                  HSN/SAC verification and exact liability.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
