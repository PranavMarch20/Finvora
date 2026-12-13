import React, { useState, useEffect, useRef } from 'react';
import { X, CheckCircle, AlertCircle, ShieldCheck } from 'lucide-react';

function getServiceFields(serviceName) {
  const name = (serviceName || '').toLowerCase();

  if (name.includes('accounting') && (name.includes('bookkeeping') || name.includes('book'))) {
    return [
      {
        id: 'accountingSoftware', label: 'Accounting Software Used', type: 'select', required: false,
        options: ['Tally', 'QuickBooks', 'Zoho Books', 'Excel/Manual', 'None', 'Other']
      },
      {
        id: 'monthlyTransactions', label: 'Approximate Monthly Transactions', type: 'select', required: false,
        options: ['<50', '50-200', '200-500', '500+']
      },
      {
        id: 'currentStatus', label: 'Current Status', type: 'select', required: false,
        options: ['New business – no books yet', 'Behind on books – need catch-up', 'Currently managed in-house']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your bookkeeping needs, volume, or any specific requirements…', minLength: 10
      }
    ];
  }

  if (name.includes('gst') && name.includes('registration') && !name.includes('return')) {
    return [
      {
        id: 'constitution', label: 'Entity / Constitution Type', type: 'select', required: true,
        options: ['Proprietorship', 'Partnership Firm', 'LLP', 'Private Limited Company', 'OPC', 'Trust / Society']
      },
      {
        id: 'registrationState', label: 'State / UT for Registration', type: 'text', required: true,
        placeholder: 'e.g. Uttar Pradesh, Delhi, Maharashtra'
      },
      {
        id: 'annualTurnover', label: 'Expected Annual Turnover', type: 'select', required: false,
        options: ['<₹20L (Voluntary)', '₹20L–₹40L', '₹40L–₹1.5Cr', '₹1.5Cr+']
      },
      {
        id: 'businessActivity', label: 'Principal Business Activity', type: 'select', required: false,
        options: ['Trading / Retail', 'Manufacturing', 'Services / Consulting', 'E-commerce / Marketplace', 'Works Contract']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your GST registration requirement, business premises status, or timeline…'
      }
    ];
  }

  if (name.includes('gst')) {
    return [
      {
        id: 'gstStatus', label: 'GST Registration Status', type: 'select', required: false,
        options: ['Regular Taxpayer', 'Composition Scheme', 'QRMP Scheme', 'Need Fresh Registration + Filings']
      },
      {
        id: 'annualTurnover', label: 'Annual Turnover Range', type: 'select', required: false,
        options: ['<₹20L', '₹20L–₹1Cr', '₹1Cr–₹5Cr', '₹5Cr+']
      },
      {
        id: 'numberOfGSTINs', label: 'Number of States / GSTINs', type: 'number', required: false,
        placeholder: 'e.g. 2', min: 1, max: 50
      },
      {
        id: 'filingFrequency', label: 'Filing Frequency', type: 'select', required: false,
        options: ['Monthly (GSTR-1 & 3B)', 'Quarterly (QRMP / CMP-08)', 'Annual (GSTR-9 / 9C)']
      },
      {
        id: 'pendingReturns', label: 'Pending Returns / Notices', type: 'textarea', required: false,
        placeholder: 'List pending return periods or any notices received'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your GST return filing or reconciliation needs…'
      }
    ];
  }

  if (name.includes('income') && (name.includes('tax') || name.includes('itr') || name.includes('return'))) {
    return [
      {
        id: 'taxpayerCategory', label: 'Taxpayer Category', type: 'select', required: false,
        options: ['Salaried Individual', 'Freelancer/Consultant', 'Proprietor', 'Partnership Firm', 'LLP', 'Private Limited Company', 'Other']
      },
      {
        id: 'financialYear', label: 'Financial Year', type: 'select', required: false,
        options: ['FY 2024-25', 'FY 2023-24', 'FY 2022-23', 'Multiple years']
      },
      {
        id: 'natureOfIncome', label: 'Nature of Income', type: 'checkbox-group', required: false,
        options: ['Salary', 'Business/Profession', 'Capital Gains', 'House Property', 'Foreign Income', 'Other']
      },
      {
        id: 'tdsDeducted', label: 'TDS Deducted', type: 'select', required: false,
        options: ['Yes', 'No', 'Partially']
      },
      {
        id: 'incomeRange', label: 'Approximate Total Income Range', type: 'select', required: false,
        options: ['<₹5L', '₹5–10L', '₹10–25L', '₹25L+']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your ITR filing needs…'
      }
    ];
  }

  if (name.includes('esic') || name.includes('esi') || name.includes('ip number')) {
    return [
      {
        id: 'employeesBelow21k', label: 'Number of Employees Earning ≤₹21,000/month', type: 'number', required: true,
        placeholder: 'e.g. 15', min: 0
      },
      {
        id: 'existingESICCode', label: 'Existing ESIC Code', type: 'text', required: false,
        placeholder: 'If already registered'
      },
      {
        id: 'stateOfOperations', label: 'State of Operations', type: 'text', required: false,
        placeholder: 'e.g. Uttar Pradesh, Delhi'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your ESIC registration, IP number, or monthly compliance needs…'
      }
    ];
  }

  if (name.includes('epf') || name.includes('epfo') || name.includes('provident fund') || name.includes('uan') || name.includes('ecr') || name.includes('pf ')) {
    return [
      {
        id: 'numberOfEmployees', label: 'Number of Employees', type: 'number', required: true,
        placeholder: 'e.g. 25', min: 1
      },
      {
        id: 'dateCrossing20', label: 'Date of Crossing 20 Employees / Planned Date', type: 'date', required: false,
        placeholder: ''
      },
      {
        id: 'existingPFCode', label: 'Existing PF Code', type: 'text', required: false,
        placeholder: 'If already registered'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your EPF registration, UAN/KYC, or ECR filing needs…'
      }
    ];
  }

  if (name.includes('dsc') || name.includes('digital signature')) {
    return [
      {
        id: 'dscType', label: 'DSC Type Required', type: 'select', required: false,
        options: ['Class 3 Individual', 'Class 3 Organisation/Company', 'Class 3 DGFT']
      },
      {
        id: 'dscValidity', label: 'Validity Required', type: 'select', required: false,
        options: ['1 Year', '2 Years', '3 Years']
      },
      {
        id: 'dscPurpose', label: 'Purpose', type: 'select', required: false,
        options: ['GST Portal', 'MCA/ROC', 'Income Tax', 'e-Tendering', 'Multiple Portals']
      },
      {
        id: 'applicantPAN', label: "Applicant's PAN", type: 'text', required: true,
        placeholder: 'ABCDE1234F', maxLength: 10
      },
      {
        id: 'dscExpiryDate', label: 'Existing DSC Expiry Date', type: 'date', required: false,
        placeholder: 'If renewal'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: false,
        placeholder: 'Any additional DSC requirements or notes…'
      }
    ];
  }

  if (name.includes('company') || name.includes('llp') || name.includes('mca') || name.includes('roc')) {
    return [
      {
        id: 'entityType', label: 'Entity Type', type: 'select', required: false,
        options: ['Private Limited Company', 'LLP', 'OPC', 'Section 8 Company', 'Partnership']
      },
      {
        id: 'registrationPurpose', label: 'Registration Purpose', type: 'select', required: false,
        options: ['New Registration', 'Annual Compliance', 'Director Change', 'Share Transfer', 'Winding Up', 'Other']
      },
      {
        id: 'stateOfRegisteredOffice', label: 'State of Registered Office', type: 'text', required: false,
        placeholder: 'e.g. Maharashtra, Delhi'
      },
      {
        id: 'dinNumbers', label: 'DIN Numbers of Directors', type: 'textarea', required: false,
        placeholder: 'List DINs if already registered'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your company / LLP compliance needs…'
      }
    ];
  }

  if (name.includes('payroll') || (name.includes('payslip') && name.includes('pf'))) {
    return [
      {
        id: 'numberOfEmployees', label: 'Number of Employees', type: 'number', required: true,
        placeholder: 'e.g. 30', min: 1
      },
      {
        id: 'payrollSoftware', label: 'Payroll Software', type: 'select', required: false,
        options: ['Excel/Manual', 'Greytip', 'Keka', 'ZingHR', 'Other']
      },
      {
        id: 'pfApplicable', label: 'PF Applicable', type: 'select', required: false,
        options: ['Yes', 'No']
      },
      {
        id: 'esiApplicable', label: 'ESI Applicable', type: 'select', required: false,
        options: ['Yes', 'No']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your payroll processing and compliance needs…'
      }
    ];
  }

  if (name.includes('mis') || name.includes('management report') || name.includes('financial planning')) {
    return [
      {
        id: 'businessSector', label: 'Business Sector', type: 'text', required: false,
        placeholder: 'e.g. Manufacturing, IT Services, Retail'
      },
      {
        id: 'monthlyRevenue', label: 'Monthly Revenue Range', type: 'select', required: false,
        options: ['<₹10L', '₹10–50L', '₹50L–₹2Cr', '₹2Cr+']
      },
      {
        id: 'existingReportingTools', label: 'Existing Reporting Tools', type: 'select', required: false,
        options: ['None', 'Excel', 'Tally', 'Zoho', 'SAP', 'Other']
      },
      {
        id: 'reportsRequired', label: 'Reports Required', type: 'textarea', required: false,
        placeholder: 'e.g. P&L, Cash Flow, KPI Dashboard'
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your MIS and reporting needs…'
      }
    ];
  }

  if (name.includes('tds')) {
    return [
      {
        id: 'tdsSections', label: 'TDS Sections Applicable', type: 'textarea', required: false,
        placeholder: 'e.g. 194C (Contractors), 194J (Professionals), 194H (Commission)'
      },
      {
        id: 'numberOfDeductees', label: 'Number of Deductees', type: 'select', required: false,
        options: ['<10', '10-50', '50-200', '200+']
      },
      {
        id: 'pendingTDSReturns', label: 'Pending TDS Returns', type: 'select', required: false,
        options: ['None', '1 Quarter', '2 Quarters', '3+ Quarters']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe your TDS compliance and tracking needs…'
      }
    ];
  }

  if (
    name.includes('certificate') || name.includes('cma') || name.includes('audit') ||
    name.includes('financial document') || name.includes('net worth') || name.includes('turnover certificate')
  ) {
    return [
      {
        id: 'documentType', label: 'Document / Certificate Type', type: 'select', required: false,
        options: [
          'Net Worth Certificate', 'Turnover Certificate', 'CMA Data / Loan Pack',
          'Provisional Financial Statements', 'Stock/Debtors Schedule',
          'GST Turnover Reconciliation', 'Audit Coordination', 'Other'
        ]
      },
      {
        id: 'purposeOfDocument', label: 'Purpose of Document', type: 'text', required: false,
        placeholder: 'e.g. Bank loan, Tender submission, Visa application'
      },
      {
        id: 'requirementTimeline', label: 'Requirement Timeline', type: 'select', required: false,
        options: ['Urgent (<3 days)', 'Normal (1-2 weeks)', 'Flexible']
      },
      {
        id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
        placeholder: 'Describe the documents or certificates you need…'
      }
    ];
  }

  return [
    {
      id: 'requirementDetails', label: 'Requirement Details', type: 'textarea', required: true,
      placeholder: `Describe your requirement for ${serviceName || 'this service'}…`
    }
  ];
}

export default function ServiceFormModal({ isOpen, onClose, serviceName, onSuccess, catalogCategories = null }) {
  const BUSINESS_TYPES = [
    'Individuals & Freelancers',
    'Proprietors & Partnerships',
    'Startups, LLPs & Companies',
    'SMEs & Manufacturers',
    'Other Business Entity'
  ];

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessType, setBusinessType] = useState('');

  const [serviceData, setServiceData] = useState({});

  const [checkboxGroups, setCheckboxGroups] = useState({});

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState(null);

  const overlayRef = useRef(null);
  const firstInputRef = useRef(null);

  const adminMatchedService = Array.isArray(catalogCategories)
    ? catalogCategories
        .flatMap((c) => c.services || [])
        .find((s) => s.name?.toLowerCase() === (serviceName || '').toLowerCase())
    : null;

  const customFields = adminMatchedService?.formFields;
  const serviceFields =
    Array.isArray(customFields) && customFields.length > 0
      ? [
          ...customFields,
          ...(customFields.some((f) => f.id === 'requirementDetails')
            ? []
            : [
                {
                  id: 'requirementDetails',
                  label: 'Requirement Details',
                  type: 'textarea',
                  required: true,
                  placeholder: `Describe your requirement for ${serviceName || 'this service'}…`
                }
              ])
        ]
      : getServiceFields(serviceName);

  useEffect(() => {
    if (isOpen) {
      setServiceData({});
      setCheckboxGroups({});
      setErrorMsg('');
      setSubmittedRef(null);
      setTimeout(() => firstInputRef.current?.focus(), 80);
    }
  }, [isOpen, serviceName]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') {
        setSubmittedRef(null);
        setErrorMsg('');
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setSubmittedRef(null);
    setErrorMsg('');
    onClose();
  };

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) handleClose();
  };

  const handleServiceField = (id, value) => {
    setServiceData(prev => ({ ...prev, [id]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleCheckboxChange = (fieldId, option) => {
    setCheckboxGroups(prev => {
      const current = prev[fieldId] || [];
      const updated = current.includes(option)
        ? current.filter(o => o !== option)
        : [...current, option];
      return { ...prev, [fieldId]: updated };
    });
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) return setErrorMsg('Please enter your full name.');
    if (!phone.trim() || phone.length < 8) return setErrorMsg('Please enter a valid phone number.');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setErrorMsg('Please enter a valid email address.');
    if (!businessType) return setErrorMsg('Please select your business type.');

    for (const field of serviceFields) {
      if (field.required) {
        if (field.type === 'checkbox-group') {
          if (!(checkboxGroups[field.id] || []).length) {
            return setErrorMsg(`Please select at least one option for "${field.label}".`);
          }
        } else {
          const val = (serviceData[field.id] || '').toString().trim();
          if (!val) return setErrorMsg(`Please fill in "${field.label}".`);
          if (field.minLength && val.length < field.minLength) {
            return setErrorMsg(`"${field.label}" must be at least ${field.minLength} characters.`);
          }
        }
      }
    }

    const serviceFormData = { ...serviceData };
    Object.keys(checkboxGroups).forEach(k => {
      serviceFormData[k] = checkboxGroups[k].join(', ');
    });

    const requirementDetailsField = serviceFormData.requirementDetails || '';

    const compiledDetails = Object.entries(serviceFormData)
      .filter(([k]) => k !== 'requirementDetails')
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');

    const finalRequirementDetails = compiledDetails
      ? `${requirementDetailsField}\n\n--- Service Fields ---\n${compiledDetails}`
      : requirementDetailsField;

    const payload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      businessType,
      serviceRequired: serviceName,
      requirementDetails: finalRequirementDetails.trim(),
      formType: 'service-specific',
      serviceFormData
    };

    setLoading(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSubmittedRef(result.referenceId || result.id || 'FIN-' + Date.now());
        if (onSuccess) onSuccess(result);
      } else {
        setErrorMsg(result.error || 'Failed to submit enquiry. Please try again.');
      }
    } catch (err) {
      console.error('ServiceFormModal submit error:', err);
      setErrorMsg('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnother = () => {
    setSubmittedRef(null);
    setErrorMsg('');
    setFullName('');
    setPhone('');
    setEmail('');
    setBusinessType('');
    setServiceData({});
    setCheckboxGroups({});
    setTimeout(() => firstInputRef.current?.focus(), 80);
  };

  const renderField = (field, idx) => {
    const isFirst = idx === 0;
    const value = serviceData[field.id] || '';

    const labelEl = (
      <label htmlFor={`sf_${field.id}`} className="field-label" style={{ display: 'block', marginBottom: 6 }}>
        {field.label}
        {field.required && <span className="req-star" style={{ color: '#e53e3e', marginLeft: 3 }}>*</span>}
      </label>
    );

    switch (field.type) {
      case 'select':
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            {labelEl}
            <select
              id={`sf_${field.id}`}
              className="form-select"
              value={value}
              onChange={e => handleServiceField(field.id, e.target.value)}
              ref={isFirst ? firstInputRef : undefined}
              required={field.required}
            >
              <option value="">Select…</option>
              {(field.options || []).map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );

      case 'textarea':
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            {labelEl}
            <textarea
              id={`sf_${field.id}`}
              className="form-textarea"
              rows={3}
              placeholder={field.placeholder || ''}
              value={value}
              onChange={e => handleServiceField(field.id, e.target.value)}
              ref={isFirst ? firstInputRef : undefined}
              required={field.required}
              minLength={field.minLength}
            />
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );

      case 'number':
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            {labelEl}
            <input
              id={`sf_${field.id}`}
              type="number"
              className="form-input"
              placeholder={field.placeholder || ''}
              value={value}
              min={field.min}
              max={field.max}
              onChange={e => handleServiceField(field.id, e.target.value)}
              ref={isFirst ? firstInputRef : undefined}
              required={field.required}
            />
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );

      case 'date':
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            {labelEl}
            <input
              id={`sf_${field.id}`}
              type="date"
              className="form-input"
              value={value}
              onChange={e => handleServiceField(field.id, e.target.value)}
              ref={isFirst ? firstInputRef : undefined}
              required={field.required}
            />
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );

      case 'checkbox-group': {
        const selected = checkboxGroups[field.id] || [];
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            <p className="field-label" style={{ marginBottom: 8 }}>
              {field.label}
              {field.required && <span className="req-star" style={{ color: '#e53e3e', marginLeft: 3 }}>*</span>}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
              {(field.options || []).map(opt => (
                <label
                  key={opt}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    fontSize: 14, cursor: 'pointer', userSelect: 'none',
                    color: 'var(--color-deep-green, #10271D)'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(opt)}
                    onChange={() => handleCheckboxChange(field.id, opt)}
                    style={{ accentColor: '#123D2B', width: 16, height: 16 }}
                  />
                  {opt}
                </label>
              ))}
            </div>
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );
      }

      default:
        return (
          <div className="form-field-group" key={field.id} style={{ marginBottom: 18 }}>
            {labelEl}
            <input
              id={`sf_${field.id}`}
              type={field.type || 'text'}
              className="form-input"
              placeholder={field.placeholder || ''}
              value={value}
              maxLength={field.maxLength}
              onChange={e => handleServiceField(field.id, e.target.value)}
              ref={isFirst ? firstInputRef : undefined}
              required={field.required}
            />
            {field.helpText && <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{field.helpText}</p>}
          </div>
        );
    }
  };

  return (
    <>
      <style>{`
        @keyframes sfm-fade-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes sfm-slide-up {
          from { opacity: 0; transform: translateY(28px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)   scale(1);    }
        }
        .sfm-overlay {
          position: fixed;
          inset: 0;
          background: rgba(9, 30, 22, 0.68);
          backdrop-filter: blur(6px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          animation: sfm-fade-in 0.18s ease;
        }
        .sfm-card {
          background: #FFFFFF;
          border: 1px solid rgba(197, 162, 83, 0.28);
          border-radius: 14px;
          width: 100%;
          max-width: 680px;
          max-height: 92vh;
          overflow-y: auto;
          padding: 0;
          position: relative;
          animation: sfm-slide-up 0.22s ease;
          box-shadow: 0 28px 64px rgba(9, 30, 22, 0.32);
          scrollbar-width: thin;
          scrollbar-color: #C5A253 transparent;
        }
        .sfm-card::-webkit-scrollbar { width: 5px; }
        .sfm-card::-webkit-scrollbar-thumb { background: #C5A253; border-radius: 4px; }
        .sfm-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 22px 28px;
          background: linear-gradient(135deg, #091E16 0%, #0F3325 100%);
          border-bottom: 2px solid #C5A253;
        }
        .sfm-body-inner {
          padding: 24px 28px 28px;
          background: #F9F7F2;
        }
        .sfm-service-label {
          font-family: var(--font-mono, monospace);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #DFC484;
          background: rgba(197, 162, 83, 0.14);
          border: 1px solid rgba(197, 162, 83, 0.35);
          display: inline-block;
          padding: 3px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }
        .sfm-service-name {
          font-family: var(--font-display, Georgia, serif);
          font-size: 22px;
          font-weight: 500;
          color: #F9F7F2;
          margin: 0;
          line-height: 1.25;
        }
        .sfm-close-btn {
          flex-shrink: 0;
          width: 34px;
          height: 34px;
          border-radius: 6px;
          border: 1px solid rgba(249, 247, 242, 0.2);
          background: rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #F9F7F2;
          transition: background 0.15s, border-color 0.15s;
          margin-top: 2px;
        }
        .sfm-close-btn:hover {
          background: rgba(197, 162, 83, 0.25);
          border-color: #C5A253;
        }
        .sfm-form-title {
          font-size: 13.5px;
          font-weight: 500;
          color: #141A17;
          margin: 0 0 18px;
          padding: 11px 14px;
          background: #FFFFFF;
          border: 1px solid rgba(15, 51, 37, 0.11);
          border-left: 3px solid #C5A253;
          border-radius: 8px;
        }
        .sfm-section-divider {
          font-family: var(--font-mono, monospace);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #0F3325;
          margin: 22px 0 14px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .sfm-section-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: rgba(15, 51, 37, 0.14);
        }
        .sfm-row-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        @media (max-width: 520px) {
          .sfm-header { padding: 18px 18px; }
          .sfm-body-inner { padding: 18px; }
          .sfm-row-2 { grid-template-columns: 1fr; }
        }
        .sfm-success {
          text-align: center;
          padding: 24px 0 8px;
          animation: sfm-fade-in 0.25s ease;
        }
        .sfm-success-icon {
          color: var(--color-forest-green, #123D2B);
          margin-bottom: 16px;
        }
        .sfm-success h3 {
          font-size: 20px;
          font-weight: 600;
          color: var(--text-primary, #111614);
          margin: 0 0 8px;
        }
        .sfm-success p {
          font-size: 14px;
          color: var(--text-secondary, #47504b);
          margin: 0 0 20px;
          line-height: 1.6;
        }
        .sfm-ref-box {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: var(--color-forest-tint, rgba(18,61,43,0.06));
          border: 1px solid var(--color-forest-border, rgba(18,61,43,0.18));
          color: var(--text-primary, #111614);
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 14px;
          margin-bottom: 20px;
        }
        .sfm-ref-box strong {
          color: var(--color-forest-green, #123D2B);
          font-size: 15px;
          letter-spacing: 0.04em;
        }
        .sfm-success-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          flex-wrap: wrap;
        }
        .sfm-privacy {
          display: flex;
          align-items: center;
          gap: 6px;
          justify-content: center;
          font-size: 12px;
          color: #6b7280;
          margin-top: 16px;
        }
`}</style>

      <div
        className="sfm-overlay"
        ref={overlayRef}
        onClick={handleOverlayClick}
        role="presentation"
      >
        <div
          className="sfm-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sfm-dialog-title"
        >

          <div className="sfm-header">
            <div className="sfm-header-text">
              <div className="sfm-service-label">FINAXIS Dedicated Service Intake</div>
              <h2 className="sfm-service-name" id="sfm-dialog-title">
                {serviceName || 'Professional Enquiry'}
              </h2>
            </div>
            <button
              type="button"
              className="sfm-close-btn"
              onClick={handleClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>

          <div className="sfm-body-inner">
          {submittedRef ? (

            <div className="sfm-success">
              <CheckCircle size={52} className="sfm-success-icon" />
              <h3>Enquiry Submitted!</h3>
              <div className="sfm-ref-box">
                <span>Reference ID:</span>
                <strong>{submittedRef}</strong>
              </div>
              <p>
                Your professional enquiry for <strong>{serviceName}</strong> has been registered
                with FINAXIS&apos;s Coordinated Service Desk. Our advisory team will reach out shortly.
              </p>
              <div className="sfm-success-actions">
                <button type="button" className="btn btn-gold" onClick={handleSubmitAnother}>
                  Submit Another
                </button>
                <button type="button" className="btn btn-forest" onClick={handleClose}>
                  Return to Website
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <p className="sfm-form-title">
                Tailored Intake Form — <strong>{serviceName}</strong>
              </p>

              {errorMsg && (
                <div
                  className="form-alert form-alert-error animate-fade-in"
                  role="alert"
                  style={{ marginBottom: 20 }}
                >
                  <AlertCircle size={17} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="sfm-section-divider">01 / Client &amp; Entity Profile</div>

              <div className="sfm-row-2">
                <div className="form-field-group" style={{ marginBottom: 16 }}>
                  <label htmlFor="sfm_fullName" className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                    Full Name <span className="req-star" style={{ color: '#e53e3e' }}>*</span>
                  </label>
                  <input
                    id="sfm_fullName"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Rajan Sharma"
                    value={fullName}
                    onChange={e => { setFullName(e.target.value); if (errorMsg) setErrorMsg(''); }}
                    required
                    ref={firstInputRef}
                  />
                </div>

                <div className="form-field-group" style={{ marginBottom: 16 }}>
                  <label htmlFor="sfm_phone" className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                    Phone Number <span className="req-star" style={{ color: '#e53e3e' }}>*</span>
                  </label>
                  <input
                    id="sfm_phone"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. +91 98765 43210"
                    value={phone}
                    onChange={e => { setPhone(e.target.value); if (errorMsg) setErrorMsg(''); }}
                    required
                  />
                </div>
              </div>

              <div className="sfm-row-2">
                <div className="form-field-group" style={{ marginBottom: 16 }}>
                  <label htmlFor="sfm_email" className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                    Email Address <span className="req-star" style={{ color: '#e53e3e' }}>*</span>
                  </label>
                  <input
                    id="sfm_email"
                    type="email"
                    className="form-input"
                    placeholder="e.g. rajan@company.com"
                    value={email}
                    onChange={e => { setEmail(e.target.value); if (errorMsg) setErrorMsg(''); }}
                    required
                  />
                </div>

                <div className="form-field-group" style={{ marginBottom: 16 }}>
                  <label htmlFor="sfm_businessType" className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                    Business Type <span className="req-star" style={{ color: '#e53e3e' }}>*</span>
                  </label>
                  <select
                    id="sfm_businessType"
                    className="form-select"
                    value={businessType}
                    onChange={e => { setBusinessType(e.target.value); if (errorMsg) setErrorMsg(''); }}
                    required
                  >
                    <option value="">Select entity type…</option>
                    {BUSINESS_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {serviceFields.length > 0 && (
                <>
                  <div className="sfm-section-divider">02 / Service-Specific Assessment</div>
                  {serviceFields.map((field, idx) => renderField(field, idx))}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-forest btn-block"
                style={{ width: '100%', marginTop: 8 }}
              >
                {loading ? 'Registering Enquiry…' : 'Submit Service Enquiry'}
              </button>

              <div className="sfm-privacy">
                <ShieldCheck size={13} />
                <span>Confidential intake under FINAXIS security controls. Never share DSC PINs, OTPs, or passwords.</span>
              </div>
            </form>
          )}
          </div>
        </div>
      </div>
    </>
  );
}
