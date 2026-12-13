import { ADMIN_ROLES } from '../config/roles.js';
import { hashPassword } from './security.js';
import { stores, createId, ensureStorageDirs } from './storage.js';

export const DEFAULT_SERVICE_CATEGORIES = [
  {
    categoryId: 'accounting',
    number: '01',
    title: 'ACCOUNTING',
    tagline: 'Books, records and reconciliations for better financial control.',
    isActive: true,
    sortOrder: 1,
    services: [
      {
        serviceId: 'srv-accounting-bookkeeping',
        name: 'Accounting & Bookkeeping',
        description: 'Day-to-day transaction recording, journal vouchers, and ledger maintenance.',
        startingPrice: '₹2,999/mo onwards',
        isActive: true,
        sortOrder: 1,
        formFields: []
      },
      {
        serviceId: 'srv-bank-reconciliation',
        name: 'Bank, Ledger & Payment Gateway Reconciliation',
        description: 'Comprehensive 2-way and 3-way reconciliations for banks, gateways, and vendor accounts.',
        startingPrice: '₹2,999/mo onwards',
        isActive: true,
        sortOrder: 2,
        formFields: []
      },
      {
        serviceId: 'srv-monthly-closing',
        name: 'Monthly Closing & Financial Statements',
        description: 'Period-end closes, balance sheets, profit & loss statements, and cash position summaries.',
        startingPrice: '₹4,999/mo onwards',
        isActive: true,
        sortOrder: 3,
        formFields: []
      },
      {
        serviceId: 'srv-freelancer-accounts',
        name: 'Individual, Freelancer & Proprietor Accounts',
        description: 'Clean personal and business account segregation with organized books of accounts.',
        startingPrice: '₹2,499/mo onwards',
        isActive: true,
        sortOrder: 4,
        formFields: []
      }
    ]
  },
  {
    categoryId: 'tax-gst',
    number: '02',
    title: 'TAX & GST',
    tagline: 'Tax preparation, return support and ongoing compliance.',
    isActive: true,
    sortOrder: 2,
    services: [
      {
        serviceId: 'srv-gst-registration',
        name: 'GST Registration',
        description: 'New GSTIN registration, state-wise amendments, and constitution-specific documentation.',
        startingPrice: '₹1,499 onwards',
        isActive: true,
        sortOrder: 1,
        formFields: []
      },
      {
        serviceId: 'srv-gst-return-filing',
        name: 'GST Return Filing',
        description: 'Timely GSTR-1, GSTR-3B, QRMP, and annual return filings with compliance tracking.',
        startingPrice: '₹1,499/mo onwards',
        isActive: true,
        sortOrder: 2,
        formFields: []
      },
      {
        serviceId: 'srv-itc-reconciliation',
        name: 'Input Tax Credit (ITC) Reconciliation',
        description: 'Maximising ITC claims by cross-matching 2B/2A ledgers against purchase registers.',
        startingPrice: '₹2,499/mo onwards',
        isActive: true,
        sortOrder: 3,
        formFields: []
      },
      {
        serviceId: 'srv-tds-support',
        name: 'TDS Support & Tax Compliance Tracking',
        description: 'TDS calculations, challan generation, quarterly 24Q/26Q returns, and Form 16 issuance.',
        startingPrice: '₹1,999/qtr onwards',
        isActive: true,
        sortOrder: 4,
        formFields: []
      },
      {
        serviceId: 'srv-itr-preparation',
        name: 'Income Tax Return Preparation (ITR)',
        description: 'Accurate ITR filing for salaried, business, freelancers, and corporate entities.',
        startingPrice: '₹999 onwards',
        isActive: true,
        sortOrder: 5,
        formFields: []
      }
    ]
  },
  {
    categoryId: 'compliance-setup',
    number: '03',
    title: 'COMPLIANCE & BUSINESS SETUP',
    tagline: 'Entity filings, payroll, registrations and professional coordination.',
    isActive: true,
    sortOrder: 3,
    services: [
      {
        serviceId: 'srv-company-llp-reg',
        name: 'Company & LLP Registration',
        description: 'Private Limited Company, LLP, OPC incorporation including MOA/AOA, name approval and ROC filings.',
        startingPrice: '₹6,999 onwards',
        isActive: true,
        sortOrder: 1,
        formFields: []
      },
      {
        serviceId: 'srv-mca-roc-compliance',
        name: 'Company, LLP & MCA/ROC Compliance',
        description: 'Annual filings (AOC-4, MGT-7), director KYC, board resolutions, and statutory registers.',
        startingPrice: '₹4,999 onwards',
        isActive: true,
        sortOrder: 2,
        formFields: []
      },
      {
        serviceId: 'srv-payroll-compliance',
        name: 'Payroll & Compliance',
        description: 'End-to-end salary processing, structured payslips, FnF settlements, and labour welfare filings.',
        startingPrice: '₹2,999/mo onwards',
        isActive: true,
        sortOrder: 3,
        formFields: []
      },
      {
        serviceId: 'srv-epf-compliance',
        name: 'EPF Establishment Registration & Compliance',
        description: 'PF code registration, ECR filing, UAN/KYC, challan coordination and EPFO notice support.',
        startingPrice: '₹2,499 onwards',
        isActive: true,
        sortOrder: 4,
        formFields: []
      },
      {
        serviceId: 'srv-esic-compliance',
        name: 'ESIC Establishment Registration & Compliance',
        description: 'ESIC registration, IP number allocation, monthly ESI contribution and compliance management.',
        startingPrice: '₹2,499 onwards',
        isActive: true,
        sortOrder: 5,
        formFields: []
      },
      {
        serviceId: 'srv-dsc-token',
        name: 'DSC Token Services',
        description: 'New DSC application, renewal, USB token procurement, installation and digital signing guidance.',
        startingPrice: '₹1,499 onwards',
        isActive: true,
        sortOrder: 6,
        formFields: []
      },
      {
        serviceId: 'srv-udyam-iec-fssai',
        name: 'Udyam, IEC, FSSAI & Business Licences',
        description: 'Micro & SME registrations, import-export code, food safety licences, and local municipal permits.',
        startingPrice: '₹1,499 onwards',
        isActive: true,
        sortOrder: 7,
        formFields: []
      },
      {
        serviceId: 'srv-trademark',
        name: 'Trademark Search & Application Support',
        description: 'Brand trademark search, classification filing, and coordination for IP protection.',
        startingPrice: '₹3,999 onwards',
        isActive: true,
        sortOrder: 8,
        formFields: []
      },
      {
        serviceId: 'srv-certificates-docs',
        name: 'Certificates & Documentation',
        description: 'Turnover certificates, net worth declarations, CMA data and professional partner liaison.',
        startingPrice: '₹1,999 onwards',
        isActive: true,
        sortOrder: 9,
        formFields: []
      },
      {
        serviceId: 'srv-audit-schedules',
        name: 'Audit Schedules & Notice Coordination',
        description: 'Tax audit readiness, statutory audit schedule preparation, and assessment notice handling.',
        startingPrice: 'Custom Quote',
        isActive: true,
        sortOrder: 10,
        formFields: []
      }
    ]
  },
  {
    categoryId: 'profitability-planning',
    number: '04',
    title: 'PROFITABILITY & FINANCIAL PLANNING',
    tagline: 'Turn business data into decisions, budgets and action plans.',
    isActive: true,
    sortOrder: 4,
    services: [
      {
        serviceId: 'srv-monthly-mis',
        name: 'Monthly MIS & Management Reports',
        description: 'Executive dashboards showing revenue drivers, cost centres, and working capital health.',
        startingPrice: '₹14,999/mo onwards',
        isActive: true,
        sortOrder: 1,
        formFields: []
      },
      {
        serviceId: 'srv-budget-variance',
        name: 'Budget Preparation & Variance Analysis',
        description: 'Detailed operating budgets matched against actuals to identify overspends and savings.',
        startingPrice: '₹9,999 onwards',
        isActive: true,
        sortOrder: 2,
        formFields: []
      },
      {
        serviceId: 'srv-cashflow-forecasts',
        name: 'Cash-flow Forecasts & Expense Monitoring',
        description: '13-week forward-looking rolling cash forecasts to ensure liquidity and working capital stability.',
        startingPrice: '₹9,999/mo onwards',
        isActive: true,
        sortOrder: 3,
        formFields: []
      },
      {
        serviceId: 'srv-kpi-dashboards',
        name: 'Profitability, KPI & Trend Dashboards',
        description: 'Unit economics, gross margin tracking, customer acquisition cost, and profitability analysis.',
        startingPrice: '₹12,999/mo onwards',
        isActive: true,
        sortOrder: 4,
        formFields: []
      },
      {
        serviceId: 'srv-cma-loan-pack',
        name: 'CMA Data, Projections & Bank-Loan Financial Packs',
        description: 'Credit Monitoring Arrangement packs, DSCR projections, and lender-ready financial dossiers.',
        startingPrice: '₹7,999 onwards',
        isActive: true,
        sortOrder: 5,
        formFields: []
      }
    ]
  }
];

export const DEFAULT_PACKAGES = [
  {
    packageId: 'essential',
    name: 'ESSENTIAL',
    price: '₹2,999',
    period: 'per month onwards',
    badge: 'Startups & Sole Proprietors',
    recommended: false,
    tagline: 'Ideal for independent professionals and small firms wanting reliable, organized books.',
    features: [
      'Basic bookkeeping',
      'Bank reconciliation',
      'Income & expense summary',
      'Compliance reminders'
    ],
    suitableFor: 'Freelancers, consultants & newly registered businesses',
    isActive: true
  },
  {
    packageId: 'business',
    name: 'BUSINESS',
    price: '₹7,999',
    period: 'per month onwards',
    badge: 'RECOMMENDED ADVISORY PLAN',
    recommended: true,
    tagline: 'Complete operational finance backbone with active tax, GST, and statutory tracking.',
    features: [
      'Bookkeeping & ledger review',
      'GST/TDS support',
      'Monthly P&L and balance sheet',
      'Receivables/payables tracking',
      'Compliance calendar'
    ],
    suitableFor: 'Trading firms, LLPs, Private Ltd companies & growing businesses',
    isActive: true
  },
  {
    packageId: 'mis-budgeting',
    name: 'MIS & BUDGETING',
    price: '₹14,999',
    period: 'per month onwards',
    badge: 'Growth & Management Control',
    recommended: false,
    tagline: 'Advanced CFO-level financial intelligence, variance analysis, and cash-flow discipline.',
    features: [
      'Monthly MIS reports',
      'Budget preparation',
      'Budget vs actual analysis',
      'Cash-flow forecast',
      'Profitability & KPI dashboards',
      'Management review pack'
    ],
    suitableFor: 'Funded startups, manufacturers, SMEs & scaling organisations',
    isActive: true
  }
];

export async function linkOrCreateCustomer({ fullName, email, phone, businessType, organizationName = '' }) {
  const normEmail = String(email || '').trim().toLowerCase();
  const normPhone = String(phone || '').replace(/\s+/g, '');
  const normName = String(fullName || '').trim().toLowerCase();

  const candidates = await stores.customers.findAll({ email: normEmail });
  let matched = null;

  for (const c of candidates) {
    const cPhone = String(c.phone || '').replace(/\s+/g, '');
    const cName = String(c.fullName || '').trim().toLowerCase();
    if (cPhone === normPhone || cName === normName) {
      matched = c;
      break;
    }
  }

  if (matched) {
    return matched;
  }

  const customer = await stores.customers.create({
    customerId: createId('CUS'),
    fullName: String(fullName || '').trim(),
    email: normEmail,
    phone: String(phone || '').trim(),
    organizationName: organizationName || '',
    businessType: businessType || 'Other Business Entity',
    status: 'Lead',
    classification: businessType || 'Standard',
    internalNotes: [],
    communicationLog: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  return customer;
}

export function normalizeLegacyStatus(status) {
  if (!status || status === 'New') return 'New Request';
  if (status === 'Proposal Sent') return 'Quotation Shared';
  if (status === 'Onboarded') return 'Approved';
  if (status === 'Closed') return 'Completed';
  return status;
}

export async function seedInitialSystemData() {
  ensureStorageDirs();

  const existingAdmins = await stores.admins.findAll({});
  const hasSuperAdmin = existingAdmins.some((a) => a.role === ADMIN_ROLES.SUPER_ADMIN);
  if (!hasSuperAdmin) {
    const seedEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@finaxis.in').toLowerCase();
    const seedPassword = process.env.ADMIN_SEED_PASSWORD || 'Finaxis@Admin2026!';
    const seedName = process.env.ADMIN_SEED_NAME || 'Super Administrator';

    await stores.admins.create({
      adminId: createId('ADM'),
      name: seedName,
      email: seedEmail,
      passwordHash: hashPassword(seedPassword),
      role: ADMIN_ROLES.SUPER_ADMIN,
      customPermissions: [],
      designation: 'Principal Administrator',
      phone: '',
      isActive: true,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorPendingSecret: null,
      twoFactorBackupHashes: [],
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdBy: 'system-seed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    console.log(`🔐 Seeded initial Super Admin: ${seedEmail}`);
  }

  const existingCatalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
  if (!existingCatalog) {
    await stores.catalogs.create({
      catalogKey: 'primary',
      categories: DEFAULT_SERVICE_CATEGORIES,
      packages: DEFAULT_PACKAGES,
      updatedAt: new Date().toISOString(),
      updatedBy: 'system-seed'
    });
  }

  const existingSettings = await stores.settings.findOne({ settingsKey: 'primary' });
  if (!existingSettings) {
    await stores.settings.create({
      settingsKey: 'primary',
      firmName: 'FINAXIS',
      firmSubtitle: 'FINANCE & BUSINESS ADVISORY',
      tagline: 'Clarity in your numbers. Confidence in your business.',
      serviceArea: 'Noida · Delhi NCR · Remote support across India',
      contactEmail: process.env.VITE_FINAXIS_EMAIL || process.env.VITE_FINOVARA_EMAIL || '',
      contactPhone: process.env.VITE_FINAXIS_PHONE || process.env.VITE_FINOVARA_PHONE || '',
      businessHours: process.env.VITE_FINAXIS_HOURS || process.env.VITE_FINOVARA_HOURS || '',
      registeredAddress: '',
      enquiryEnabled: true,
      autoAcknowledgeMessage:
        'Stage 01: Understand — Our advisory desk will reach out within 1 business day to confirm entity details, scope and timeline.',
      sessionExpiryHours: 8,
      notifications: {
        emailOnNewRequest: true,
        customerAutoAckEmail: true,
        alertEmailRecipient: process.env.ADMIN_ALERT_EMAIL || '',
        deadlineReminderHours: 24,
        overdueTaskAlerts: true
      },
      branding: {
        primaryColor: '#0F3325',
        accentColor: '#C5A253',
        footerNote:
          'Certificates, audits, attestations and reserved professional functions are issued or performed only by appropriately qualified and authorised professionals where required.'
      },
      updatedAt: new Date().toISOString(),
      updatedBy: 'system-seed'
    });
  } else if (existingSettings.firmName === 'FINOVARA') {
    await stores.settings.updateOne('primary', {
      firmName: 'FINAXIS',
      branding: {
        ...(existingSettings.branding || {}),
        primaryColor: '#0F3325',
        accentColor: '#C5A253'
      }
    });
  }

  // Normalize any legacy enquiries and backfill linked customers
  const allEnquiries = await stores.enquiries.findAll({});
  for (const enq of allEnquiries) {
    const updates = {};
    const normalizedStatus = normalizeLegacyStatus(enq.status);
    if (normalizedStatus !== enq.status) {
      updates.status = normalizedStatus;
    }
    if (!enq.customerId) {
      const cust = await linkOrCreateCustomer({
        fullName: enq.fullName,
        email: enq.email,
        phone: enq.phone,
        businessType: enq.businessType
      });
      updates.customerId = cust.customerId;
    }
    if (!Array.isArray(enq.timeline) || enq.timeline.length === 0) {
      updates.timeline = [
        {
          id: createId('TL'),
          action: 'Request Created',
          details: `Submitted for ${enq.serviceRequired}`,
          actorId: 'visitor',
          actorName: enq.fullName,
          timestamp: enq.createdAt || new Date().toISOString()
        }
      ];
    }
    if (typeof enq.isUnread !== 'boolean') {
      updates.isUnread = normalizedStatus === 'New Request';
    }
    if (Object.keys(updates).length > 0) {
      await stores.enquiries.updateOne(enq.referenceId, updates);
    }
  }
}
