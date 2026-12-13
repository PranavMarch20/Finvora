import React from 'react';
import { ArrowUp } from 'lucide-react';

export default function Footer({ onOpenLegal, onOpenAdminPortal, publicSettings }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">

      <div className="footer-top-strip">
        <div className="container footer-strip-content">
          <div className="strip-branding">
            <span className="strip-f-mark">■</span>
            <span>FINAXIS COORDINATED ADVISORY DESK</span>
          </div>
          <div className="strip-contact-meta">
            <span>{publicSettings?.serviceArea || 'Noida · Delhi NCR · Remote Support Across India'}</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="btn-scroll-top"
              aria-label="Scroll back to top"
            >
              <span>Back to Top</span>
              <ArrowUp size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="container footer-main-content">
        <div className="footer-grid">

          <div className="footer-col footer-col-brand">
            <div className="footer-logo">
              <div className="footer-logo-icon">
                <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                  <path d="M13 12H35V17H19V22H31V27H19V36H13V12Z" fill="#F9F7F2" />
                  <rect x="27" y="31" width="9" height="5" rx="1.5" fill="#C5A253" />
                </svg>
              </div>
              <div>
                <div className="footer-brand-name">
                  {publicSettings?.firmName === 'FINOVARA' ? 'FINAXIS' : (publicSettings?.firmName || 'FINAXIS')}
                </div>
                <div className="footer-brand-sub">{publicSettings?.firmSubtitle || 'FINANCE & BUSINESS ADVISORY'}</div>
              </div>
            </div>

            <p className="footer-bio">
              From everyday bookkeeping to tax compliance, business registrations and financial reporting,
              FINAXIS helps individuals and businesses stay organised, informed and ready for what comes next.
            </p>
            {publicSettings?.registeredAddress && (
              <p className="footer-address">{publicSettings.registeredAddress}</p>
            )}

          </div>

          <div className="footer-col flex-col gap-3">
            <h4 className="footer-heading">Service Desk Pillars</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#services" className="footer-link">
                  <span className="link-num">01</span> Accounting &amp; Bookkeeping
                </a>
              </li>
              <li>
                <a href="#services" className="footer-link">
                  <span className="link-num">02</span> Tax &amp; Statutory Compliance
                </a>
              </li>
              <li>
                <a href="#services" className="footer-link">
                  <span className="link-num">03</span> Registrations &amp; Licences
                </a>
              </li>
              <li>
                <a href="#services" className="footer-link">
                  <span className="link-num">04</span> MIS &amp; Budgeting
                </a>
              </li>
              <li>
                <a href="#certificates" className="footer-link">
                  <span className="link-num">05</span> Certificates &amp; CMA Packs
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col flex-col gap-3">
            <h4 className="footer-heading">Advisory Packages</h4>
            <ul className="footer-packages-list">
              <li>
                <a href="#packages" className="footer-pkg-item">
                  <div className="pkg-item-head">
                    <span className="pkg-name">ESSENTIAL</span>
                    <span className="pkg-price">₹2,999/mo*</span>
                  </div>
                  <span className="pkg-desc">Bookkeeping, reconciliations &amp; summaries</span>
                </a>
              </li>
              <li>
                <a href="#packages" className="footer-pkg-item footer-pkg-featured">
                  <div className="pkg-item-head">
                    <span className="pkg-name">BUSINESS</span>
                    <span className="pkg-price">₹7,999/mo*</span>
                  </div>
                  <span className="pkg-desc">Ledgers, GST/TDS, P&amp;L &amp; compliance calendar</span>
                </a>
              </li>
              <li>
                <a href="#packages" className="footer-pkg-item">
                  <div className="pkg-item-head">
                    <span className="pkg-name">MIS &amp; BUDGETING</span>
                    <span className="pkg-price">₹14,999/mo*</span>
                  </div>
                  <span className="pkg-desc">Variance analysis, cash flow &amp; KPI dashboards</span>
                </a>
              </li>
            </ul>
            <span className="indicative-note">*Indicative starting prices.</span>
          </div>

          <div className="footer-col flex-col gap-3">
            <h4 className="footer-heading">Operating Governance</h4>
            <ul className="footer-links-list">
              <li><a href="#controls" className="footer-link">Scope Before Work Standard</a></li>
              <li><a href="#controls" className="footer-link">One Central Task Register</a></li>
              <li><a href="#controls" className="footer-link">Maker-Checker Review Protocol</a></li>
              <li><a href="#controls" className="footer-link">Deadline &amp; Evidence Log</a></li>
              <li><a href="#process" className="footer-link">Four-Stage Working Method</a></li>
            </ul>

            <div className="admin-quick-link-box mt-3">
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="btn-admin-drawer"
              >
                <span className="pt-3">Admin Portal</span>
              </button>
            </div>
          </div>

        </div>

        <div className="footer-scope-note-bar">
          <p>
            <strong>Professional Scope Note:</strong> Certificates, audits, attestations and reserved professional functions are issued or performed only by appropriately qualified and authorised professionals where required. Fees and acceptance depend on eligibility, verification and the recipient's prescribed format.
          </p>
        </div>

        <div className="footer-bottom-bar">
          <div className="copyright-text">
            © 2026 FINAXIS – Finance &amp; Business Advisory. All rights reserved.
          </div>

          <div className="legal-links-row">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="legal-btn"
            >
              Privacy Policy
            </button>
            <span className="sep">•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="legal-btn"
            >
              Terms of Service
            </button>
            <span className="sep">•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="legal-btn"
            >
              Professional Disclaimer
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
