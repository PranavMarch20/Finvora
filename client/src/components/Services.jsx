import React, { useState } from 'react';
import {
  BookOpen,
  Receipt,
  Building,
  TrendingUp,
  Layers,
  ArrowRight,
  Search,
  Calculator,
  Shield,
  FileKey,
  FileCheck2
} from 'lucide-react';

const ICON_BY_CATEGORY = {
  accounting: BookOpen,
  'tax-gst': Receipt,
  'compliance-setup': Building,
  'profitability-planning': TrendingUp
};

const CATEGORY_VISUAL_META = {
  accounting: {
    themeClass: 'cat-theme-accounting',
    badge: 'CORE FINANCIAL LEDGERS',
    quickLinks: []
  },
  'tax-gst': {
    themeClass: 'cat-theme-tax',
    badge: 'INDIRECT & DIRECT TAXATION',
    quickLinks: [
      { label: 'GST Calculator', href: '#gst-calculator', icon: Calculator },
      { label: 'Income Tax Calculator', href: '#income-tax-calculator', icon: Calculator }
    ]
  },
  'compliance-setup': {
    themeClass: 'cat-theme-compliance',
    badge: 'ENTITY, LABOUR & DIGITAL IDENTITY',
    quickLinks: [
      { label: 'EPFO & ESIC Desk', href: '#epfo-esic', icon: Shield },
      { label: 'DSC Token Hub', href: '#dsc-token', icon: FileKey },
      { label: 'Certificates & Packs', href: '#certificates', icon: FileCheck2 }
    ]
  },
  'profitability-planning': {
    themeClass: 'cat-theme-advisory',
    badge: 'EXECUTIVE MIS & CFO INTELLIGENCE',
    quickLinks: []
  }
};

export default function Services({ onSelectService, categoriesData = null }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const defaultServiceCategories = [
    {
      id: 'accounting',
      number: '01',
      title: 'ACCOUNTING',
      tagline: 'Books, records and reconciliations for better financial control.',
      icon: BookOpen,
      services: [
        {
          name: 'Accounting & Bookkeeping',
          description: 'Day-to-day transaction recording, journal vouchers, and ledger maintenance.'
        },
        {
          name: 'Bank, Ledger & Payment Gateway Reconciliation',
          description: 'Comprehensive 2-way and 3-way reconciliations for banks, gateways, and vendor accounts.'
        },
        {
          name: 'Monthly Closing & Financial Statements',
          description: 'Period-end closes, balance sheets, profit & loss statements, and cash position summaries.'
        },
        {
          name: 'Individual, Freelancer & Proprietor Accounts',
          description: 'Clean personal and business account segregation with organized books of accounts.'
        }
      ]
    },
    {
      id: 'tax-gst',
      number: '02',
      title: 'TAX & GST',
      tagline: 'Tax preparation, return support and ongoing compliance.',
      icon: Receipt,
      services: [
        {
          name: 'GST Registration',
          description: 'New GSTIN registration, state-wise amendments, and constitution-specific documentation.'
        },
        {
          name: 'GST Return Filing',
          description: 'Timely GSTR-1, GSTR-3B, QRMP, and annual return filings with compliance tracking.'
        },
        {
          name: 'Input Tax Credit (ITC) Reconciliation',
          description: 'Maximising ITC claims by cross-matching 2B/2A ledgers against purchase registers.'
        },
        {
          name: 'TDS Support & Tax Compliance Tracking',
          description: 'TDS calculations, challan generation, quarterly 24Q/26Q returns, and Form 16 issuance.'
        },
        {
          name: 'Income Tax Return Preparation (ITR)',
          description: 'Accurate ITR filing for salaried, business, freelancers, and corporate entities.'
        }
      ]
    },
    {
      id: 'compliance-setup',
      number: '03',
      title: 'COMPLIANCE & BUSINESS SETUP',
      tagline: 'Entity filings, payroll, registrations and professional coordination.',
      icon: Building,
      services: [
        {
          name: 'Company & LLP Registration',
          description: 'Private Limited Company, LLP, OPC incorporation including MOA/AOA, name approval and ROC filings.'
        },
        {
          name: 'Company, LLP & MCA/ROC Compliance',
          description: 'Annual filings (AOC-4, MGT-7), director KYC, board resolutions, and statutory registers.'
        },
        {
          name: 'Payroll & Compliance',
          description: 'End-to-end salary processing, structured payslips, FnF settlements, and labour welfare filings.'
        },
        {
          name: 'EPF Establishment Registration & Compliance',
          description: 'PF code registration, ECR filing, UAN/KYC, challan coordination and EPFO notice support.'
        },
        {
          name: 'ESIC Establishment Registration & Compliance',
          description: 'ESIC registration, IP number allocation, monthly ESI contribution and compliance management.'
        },
        {
          name: 'DSC Token Services',
          description: 'New DSC application, renewal, USB token procurement, installation and digital signing guidance.'
        },
        {
          name: 'Udyam, IEC, FSSAI & Business Licences',
          description: 'Micro & SME registrations, import-export code, food safety licences, and local municipal permits.'
        },
        {
          name: 'Trademark Search & Application Support',
          description: 'Brand trademark search, classification filing, and coordination for IP protection.'
        },
        {
          name: 'Certificates & Documentation',
          description: 'Turnover certificates, net worth declarations, CMA data and professional partner liaison.'
        },
        {
          name: 'Audit Schedules & Notice Coordination',
          description: 'Tax audit readiness, statutory audit schedule preparation, and assessment notice handling.'
        }
      ]
    },
    {
      id: 'profitability-planning',
      number: '04',
      title: 'PROFITABILITY & FINANCIAL PLANNING',
      tagline: 'Turn business data into decisions, budgets and action plans.',
      icon: TrendingUp,
      services: [
        {
          name: 'Monthly MIS & Management Reports',
          description: 'Executive dashboards showing revenue drivers, cost centres, and working capital health.'
        },
        {
          name: 'Budget Preparation & Variance Analysis',
          description: 'Detailed operating budgets matched against actuals to identify overspends and savings.'
        },
        {
          name: 'Cash-flow Forecasts & Expense Monitoring',
          description: '13-week forward-looking rolling cash forecasts to ensure liquidity and working capital stability.'
        },
        {
          name: 'Profitability, KPI & Trend Dashboards',
          description: 'Unit economics, gross margin tracking, customer acquisition cost, and profitability analysis.'
        },
        {
          name: 'CMA Data, Projections & Bank-Loan Financial Packs',
          description: 'Credit Monitoring Arrangement packs, DSCR projections, and lender-ready financial dossiers.'
        }
      ]
    }
  ];

  const serviceCategories =
    Array.isArray(categoriesData) && categoriesData.length > 0
      ? categoriesData.map((cat) => ({
          id: cat.id || cat.categoryId,
          number: cat.number || '01',
          title: cat.title,
          tagline: cat.tagline,
          icon: ICON_BY_CATEGORY[cat.id || cat.categoryId] || Layers,
          services: cat.services || []
        }))
      : defaultServiceCategories;

  const filteredCategories = serviceCategories
    .filter((cat) => activeFilter === 'all' || cat.id === activeFilter)
    .map((cat) => ({
      ...cat,
      services: cat.services.filter(
        (s) =>
          searchTerm.trim() === '' ||
          s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }))
    .filter((cat) => cat.services.length > 0);

  const handleServiceKeyDown = (event, category, serviceName) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectService(category, serviceName);
    }
  };

  return (
    <section id="services" className="section section-white services-section">
      <div className="container">
        <div className="services-header-row">
          <div>
            <span className="section-tag">01 / ADVISORY PRACTICE AREAS</span>
            <h2 className="section-heading">Complete support across your business journey.</h2>
            <p className="section-lead">
              Every service line opens a dedicated, discipline-specific intake form structured for rapid onboarding under FINAXIS's Coordinated Service Desk.
            </p>
          </div>

          <div className="service-search-box">
            <Search size={17} className="search-icon" />
            <label className="visually-hidden" htmlFor="service-search">Search services</label>
            <input
              type="text"
              id="service-search"
              placeholder="Search services (GST, MIS, EPFO, DSC, ITR)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="service-search-input"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} className="clear-search-btn">
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="category-filter-bar" aria-label="Filter services by category">
          <button
            type="button"
            className={`filter-chip ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
            aria-pressed={activeFilter === 'all'}
          >
            All Disciplines ({serviceCategories.reduce((acc, c) => acc + c.services.length, 0)})
          </button>
          {serviceCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`filter-chip ${activeFilter === cat.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(cat.id)}
              aria-pressed={activeFilter === cat.id}
            >
              {cat.title} ({cat.services.length})
            </button>
          ))}
        </div>

        <div className="services-categories-container">
          {filteredCategories.map((cat) => {
            const Icon = cat.icon;
            const visual = CATEGORY_VISUAL_META[cat.id] || {
              themeClass: 'cat-theme-default',
              badge: 'SPECIALISED PRACTICE',
              quickLinks: []
            };

            return (
              <div key={cat.id} className={`category-block ${visual.themeClass}`}>
                <div className="category-block-header">
                  <div className="category-meta-left">
                    <div className="category-icon-box">
                      <Icon size={22} />
                    </div>
                    <div>
                      <div className="category-num-tag">{cat.number} • {visual.badge}</div>
                      <h3 className="category-title">{cat.title}</h3>
                      <p className="category-tagline">{cat.tagline}</p>
                    </div>
                  </div>

                  <div className="category-header-right">
                    {cat.id === 'profitability-planning' && (
                      <div className="advisory-sparkline-pill" aria-hidden="true">
                        <svg width="76" height="24" viewBox="0 0 76 24" fill="none">
                          <path
                            d="M2 20L16 15L28 17L44 9L58 11L74 3"
                            stroke="#C5A253"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <circle cx="74" cy="3" r="2.5" fill="#8CC4A1" />
                        </svg>
                        <span>MIS &amp; KPI Track</span>
                      </div>
                    )}
                    {visual.quickLinks.map((ql) => {
                      const QIcon = ql.icon;
                      return (
                        <a key={ql.href} href={ql.href} className="cat-quick-link">
                          <QIcon size={13} />
                          <span>{ql.label}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>

                <div className={`services-items-grid ${cat.id === 'accounting' ? 'grid-2-col' : ''}`}>
                  {cat.services.map((item, idx) => (
                    <div
                      key={item.serviceId || idx}
                      className="service-interactive-card"
                      onClick={() => onSelectService(cat.id, item.name)}
                      onKeyDown={(event) => handleServiceKeyDown(event, cat.id, item.name)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Enquire for ${item.name}`}
                    >
                      <div className="service-card-top">
                        <span className="service-index-badge tabular-nums">
                          {cat.number}.{String(idx + 1).padStart(2, '0')}
                        </span>
                        <h4 className="service-item-name">{item.name}</h4>
                      </div>
                      <p className="service-item-desc">{item.description}</p>

                      <div className="service-card-action">
                        <span className="action-text">Open Dedicated Form</span>
                        <ArrowRight size={14} className="action-arrow" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="services-footer-assurance">
          <div className="assurance-text">
            <strong>Need an integrated multi-discipline mandate?</strong> We structure unified monthly retainers combining bookkeeping, GST/TDS filings, payroll compliance, and executive MIS under one desk.
          </div>
          <button
            type="button"
            onClick={() => onSelectService('custom', 'Custom Multi-Service Advisory Scope')}
            className="btn btn-gold btn-sm"
          >
            <span>Request Custom Scope Review</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
