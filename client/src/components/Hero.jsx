import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Calculator,
  FileKey,
  Shield,
  BookOpen,
  Receipt,
  Building,
  TrendingUp
} from 'lucide-react';

export default function Hero({ onOpenEnquiry, onSelectService }) {
  const serviceDeskItems = [
    { number: '01', title: 'Accounting & Bookkeeping', subtitle: 'Ledgers, reconciliations & closes', category: 'accounting', icon: BookOpen },
    { number: '02', title: 'Tax & Statutory Compliance', subtitle: 'GST, TDS & Income Tax filings', category: 'tax-gst', icon: Receipt },
    { number: '03', title: 'Registrations & Licences', subtitle: 'MCA/ROC, EPFO, ESIC & DSC', category: 'compliance-setup', icon: Building },
    { number: '04', title: 'MIS & Budgeting', subtitle: 'Cash flows, KPIs & CMA packs', category: 'profitability-planning', icon: TrendingUp }
  ];

  const handleDeskItemKeyDown = (event, item) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectService(item.category, item.title);
    }
  };

  return (
    <section id="overview" className="hero-section">
      <div className="hero-backdrop-grid" aria-hidden="true" />
      <div className="container">
        <div className="hero-container">
          <div className="hero-editorial">
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-dot" />
              <span>INSTITUTIONAL FINANCE, TAX &amp; COMPLIANCE PLATFORM</span>
            </div>

            <h1 className="hero-title">
              Clarity in your numbers.<br />
              <em className="hero-accent-italic">Confidence</em> in your business.
            </h1>

            <p className="hero-description">
              From everyday bookkeeping to tax compliance, business registrations, labour filings, and executive financial reporting,
              <strong> FINAXIS</strong> equips founders and enterprises to stay organised, audit-ready, and decisive.
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                onClick={() => onOpenEnquiry()}
                className="btn btn-forest hero-btn-main"
              >
                <span>Book a Consultation</span>
                <ArrowRight size={16} />
              </button>

              <a href="#services" className="btn btn-outline-dark hero-btn-sub">
                <span>Explore Services</span>
              </a>
            </div>

            <div className="hero-quick-links" aria-label="Direct platform tools and compliance hubs">
              <a href="#gst-calculator" className="hero-quick-pill">
                <Calculator size={13} />
                <span>GST Calculator</span>
              </a>
              <a href="#income-tax-calculator" className="hero-quick-pill">
                <Calculator size={13} />
                <span>Income Tax Calculator</span>
              </a>
              <a href="#epfo-esic" className="hero-quick-pill">
                <Shield size={13} />
                <span>EPFO &amp; ESIC Desk</span>
              </a>
              <a href="#dsc-token" className="hero-quick-pill">
                <FileKey size={13} />
                <span>DSC Token Services</span>
              </a>
            </div>

            <div className="hero-trust-row">
              <div className="trust-item">
                <span className="trust-dot" />
                <span>Scope Before Work Protocol</span>
              </div>
              <div className="trust-item">
                <span className="trust-dot" />
                <span>Maker-Checker Review Standard</span>
              </div>
              <div className="trust-item">
                <span className="trust-dot" />
                <span>Timely Statutory Deadlines</span>
              </div>
            </div>
          </div>

          <div className="hero-desk-wrapper">
            <div className="service-desk-card">
              <div className="desk-header">
                <div className="desk-header-top">
                  <div className="desk-badge">
                    <span className="desk-indicator" />
                    <span className="desk-tag">ONE COORDINATED SERVICE DESK</span>
                  </div>
                  <span className="desk-monogram">FINAXIS</span>
                </div>
                <h2 className="desk-headline">
                  Business essentials,<br />
                  managed with precision.
                </h2>
              </div>

              <div className="desk-items-list">
                {serviceDeskItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.number}
                      className="desk-item"
                      onClick={() => onSelectService(item.category, item.title)}
                      onKeyDown={(event) => handleDeskItemKeyDown(event, item)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Enquire for ${item.title}`}
                    >
                      <span className="desk-num">{item.number}</span>
                      <div className="desk-item-body">
                        <span className="desk-name">{item.title}</span>
                        <span className="desk-sub">{item.subtitle}</span>
                      </div>
                      <span className="desk-item-right">
                        <Icon size={15} className="desk-cat-icon" />
                        <ArrowRight size={15} className="desk-arrow" />
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="desk-assurance-strip">
                <div className="desk-assurance-cell">
                  <span className="assurance-k">Workflow</span>
                  <span className="assurance-v">4-Stage Governed</span>
                </div>
                <div className="desk-assurance-cell">
                  <span className="assurance-k">Quality Gate</span>
                  <span className="assurance-v">Maker-Checker</span>
                </div>
                <div className="desk-assurance-cell">
                  <span className="assurance-k">Retainers</span>
                  <span className="assurance-v">From ₹2,999/mo</span>
                </div>
              </div>

              <div className="desk-footer">
                <div className="desk-meta">
                  <ShieldCheck size={17} className="desk-meta-icon" />
                  <span>Single point accountability with qualified partner coordination</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEnquiry({ serviceRequired: 'Coordinated Service Desk Advisory' })}
                  className="desk-action-link"
                >
                  <span>Request Desk Onboarding</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
