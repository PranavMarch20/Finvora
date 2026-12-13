import React, { useState, useEffect } from 'react';
import {
  Send,
  MapPin,
  Mail,
  Phone,
  Clock,
  CheckCircle,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';

const contactDetails = {
  email: import.meta.env.VITE_FINAXIS_EMAIL || import.meta.env.VITE_FINOVARA_EMAIL || '',
  phone: import.meta.env.VITE_FINAXIS_PHONE || import.meta.env.VITE_FINOVARA_PHONE || '',
  hours: import.meta.env.VITE_FINAXIS_HOURS || import.meta.env.VITE_FINOVARA_HOURS || ''
};

export default function EnquirySection({
  initialValues = {},
  onSuccessEnquiry,
  publicSettings = null,
  catalogCategories = null
}) {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    businessType: '',
    serviceRequired: '',
    requirementDetails: '',
    selectedPackage: ''
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    if (initialValues) {
      setFormData(prev => ({
        ...prev,
        fullName: prev.fullName || initialValues.fullName || '',
        email: prev.email || initialValues.email || '',
        businessType: initialValues.businessType || prev.businessType,
        serviceRequired: initialValues.serviceRequired || prev.serviceRequired,
        selectedPackage: initialValues.selectedPackage || prev.selectedPackage
      }));
    }
  }, [initialValues]);

  const businessTypes = [
    'Individuals & Freelancers',
    'Proprietors & Partnerships',
    'Startups, LLPs & Companies',
    'SMEs & Manufacturers',
    'Other Business Entity'
  ];

  const servicesList = [
    'Accounting & Bookkeeping',
    'Bank, Ledger & Gateway Reconciliation',
    'Monthly Closing & Financial Statements',
    'Individual, Freelancer & Proprietor Accounts',
    'GST Registration & Return Support',
    'Input Tax Credit (ITC) Reconciliation',
    'TDS Support & Tax Compliance Tracking',
    'Income Tax Return Preparation (ITR)',
    'Company & LLP Registration',
    'Company, LLP & MCA/ROC Compliance',
    'Payroll & Compliance',
    'EPF Establishment Registration & Compliance',
    'Employee UAN & KYC Assistance',
    'Monthly PF Contribution & ECR Filing Support',
    'ESIC Establishment Registration & Compliance',
    'Employee Registration & IP Number Assistance',
    'Monthly ESI Contribution Support',
    'DSC Token Services – New Application',
    'DSC Token Services – Renewal',
    'DSC Installation & Configuration',
    'Udyam, IEC, FSSAI & Business Licences',
    'Trademark Search & Application Support',
    'Certificates & Documentation',
    'Audit Schedules & Notice Coordination',
    'Monthly MIS & Management Reports',
    'Budget Preparation & Variance Analysis',
    'Cash-flow Forecasts & Expense Monitoring',
    'Profitability, KPI & Trend Dashboards',
    'CMA Data, Projections & Bank-Loan Financial Packs',
    'Coordinated Service Desk Advisory (Full Scope)'
  ];

  const dynamicServices = Array.isArray(catalogCategories)
    ? catalogCategories.flatMap((c) => (c.services || []).map((s) => s.name))
    : [];
  const mergedServicesList = Array.from(new Set([...servicesList, ...dynamicServices]));

  const resolvedEmail = publicSettings?.contactEmail || contactDetails.email;
  const resolvedPhone = publicSettings?.contactPhone || contactDetails.phone;
  const resolvedHours = publicSettings?.businessHours || contactDetails.hours;
  const resolvedArea = publicSettings?.serviceArea || 'Noida · Delhi NCR · Remote support across India';

  const contactPoints = [
    {
      label: 'SERVICE AREA',
      value: resolvedArea,
      icon: MapPin
    },
    resolvedEmail && {
      label: 'BUSINESS EMAIL',
      value: resolvedEmail,
      icon: Mail
    },
    resolvedPhone && {
      label: 'PHONE / WHATSAPP',
      value: resolvedPhone,
      icon: Phone
    },
    resolvedHours && {
      label: 'BUSINESS HOURS',
      value: resolvedHours,
      icon: Clock
    }
  ].filter(Boolean);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!formData.phone.trim() || formData.phone.length < 8) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      setErrorMsg('Please enter a valid work or personal email address.');
      return;
    }
    if (!formData.businessType) {
      setErrorMsg('Please select your business type from the dropdown.');
      return;
    }
    if (!formData.serviceRequired) {
      setErrorMsg('Please select the primary service required.');
      return;
    }
    if (!formData.requirementDetails.trim() || formData.requirementDetails.length < 5) {
      setErrorMsg('Please provide a brief description of your requirement or upcoming deadline.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setSuccessData(result);
        if (onSuccessEnquiry) onSuccessEnquiry(result);

        setFormData({
          fullName: '',
          phone: '',
          email: '',
          businessType: '',
          serviceRequired: '',
          requirementDetails: '',
          selectedPackage: ''
        });
      } else {
        setErrorMsg(result.error || 'Failed to submit enquiry. Please check the details and try again.');
      }
    } catch (err) {
      console.error('Submission error:', err);
      setErrorMsg('Unable to connect to the advisory server. Please check your network or try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="section section-deep enquiry-section">
      <div className="container">

        <div className="enquiry-top-header">
          <span className="section-tag">05 / CONSULTATION &amp; ENQUIRY DESK</span>
          <h2 className="section-heading">Let&apos;s make business simpler.</h2>
          <p className="section-lead">
            Connect directly with our Coordinated Service Desk. Tell us about your business structure,
            service priorities, and deadlines to receive a structured scope proposal.
          </p>
        </div>

        <div className="grid-2 enquiry-main-grid">

          <div className="contact-info-panel">

            <div className="panel-header-box">
              <span className="desk-online-badge">
                <span className="pulsing-green-dot"></span>
                <span>COORDINATED SERVICE DESK ACTIVE</span>
              </span>
              <h3 className="panel-title">Business Reach &amp; Service Desk</h3>
              <p className="panel-desc">
                Serving founders, proprietors, and enterprise managers across India with responsive digital delivery and dedicated desk support.
              </p>
            </div>

            <div className="contact-points-list">
              {contactPoints.map((point) => {
                const Icon = point.icon;

                return (
                  <div key={point.label} className="contact-point-item">
                    <div className="point-icon-box">
                      <Icon size={20} />
                    </div>
                    <div className="point-text-block">
                      <span className="point-label">{point.label}</span>
                      <span className="point-value">{point.value}</span>
                    </div>
                  </div>
                );
              })}

            </div>

          </div>

          <div className="enquiry-form-card">

            <div className="form-card-header">
              <h3 className="form-title">Consultation Enquiry Form</h3>
            </div>

            {errorMsg && (
              <div className="form-alert form-alert-error animate-fade-in" role="alert">
                <AlertCircle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            {successData && (
              <div className="form-alert form-alert-success animate-fade-in" role="status">
                <CheckCircle size={20} className="success-icon" />
                <div className="success-content">
                  <div className="success-title">Enquiry Registered Successfully!</div>
                  <div className="success-ref">
                    Reference ID: <strong>{successData.referenceId}</strong>
                  </div>
                  <p className="success-next">{successData.nextStep}</p>
                  <button
                    type="button"
                    onClick={() => setSuccessData(null)}
                    className="btn btn-sm btn-lime mt-2"
                  >
                    Submit Another Requirement
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="finaxis-enquiry-form">

              <div className="form-row-2">
                <div className="form-field-group">
                  <label htmlFor="fullName" className="field-label">
                    Full Name <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    required
                    placeholder="e.g. Rajan Sharma"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="form-input"
                  />
                </div>

                <div className="form-field-group">
                  <label htmlFor="phone" className="field-label">
                    Phone Number <span className="req-star">*</span>
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={formData.phone}
                    onChange={handleChange}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label htmlFor="email" className="field-label">
                  Email Address <span className="req-star">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  placeholder="e.g. rajan@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-field-group">
                <label htmlFor="businessType" className="field-label">
                  Business Type <span className="req-star">*</span>
                </label>
                <select
                  id="businessType"
                  name="businessType"
                  required
                  value={formData.businessType}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select your entity classification...</option>
                  {businessTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="form-field-group">
                <label htmlFor="serviceRequired" className="field-label">
                  Service Required <span className="req-star">*</span>
                </label>
                <select
                  id="serviceRequired"
                  name="serviceRequired"
                  required
                  value={formData.serviceRequired}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select service priority...</option>
                  {mergedServicesList.map((srv) => (
                    <option key={srv} value={srv}>{srv}</option>
                  ))}
                </select>
              </div>

              {formData.selectedPackage && (
                <div className="selected-package-badge-row">
                  <span className="selected-tag-label">Selected Advisory Plan:</span>
                  <span className="selected-tag-val">{formData.selectedPackage}</span>
                  <button
                    type="button"
                    className="btn-clear-tag"
                    onClick={() => setFormData(p => ({ ...p, selectedPackage: '' }))}
                    aria-label="Remove selected advisory plan"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="form-field-group">
                <label htmlFor="requirementDetails" className="field-label">
                  Brief Requirement / Deadline <span className="req-star">*</span>
                </label>
                <textarea
                  id="requirementDetails"
                  name="requirementDetails"
                  required
                  rows={4}
                  placeholder="Provide context regarding transaction volumes, pending GST returns, entity incorporation, or statutory cut-off dates..."
                  value={formData.requirementDetails}
                  onChange={handleChange}
                  className="form-textarea"
                />
                <span className="field-helper">Minimum 10 characters. Include any urgent statutory deadlines.</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-lime btn-block submit-enquiry-btn"
              >
                {loading ? (
                  <span>Processing Registration...</span>
                ) : (
                  <>
                    <Send size={16} />
                    <span>SUBMIT ENQUIRY TO SERVICE DESK</span>
                  </>
                )}
              </button>

              <div className="form-privacy-note">
                <ShieldCheck size={14} />
                <span>Your details are processed under our strict scope governance and confidentiality controls.</span>
              </div>

            </form>

          </div>

        </div>

      </div>
    </section>
  );
}
