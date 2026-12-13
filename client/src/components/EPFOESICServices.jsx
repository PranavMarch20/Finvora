import { Shield, Heart, ArrowRight, CalendarClock, Users, CheckCircle2 } from "lucide-react";

const epfoServices = [
  {
    code: "PF-01",
    name: "EPF Establishment Registration Assistance",
    description:
      "Guidance for obtaining EPF code from EPFO for new establishments crossing the 20-employee threshold.",
  },
  {
    code: "PF-02",
    name: "Employee UAN & KYC Assistance",
    description:
      "Allotment and seeding of Universal Account Numbers, Aadhaar, PAN, and bank KYC for all enrolled employees.",
  },
  {
    code: "PF-03",
    name: "Monthly PF Contribution & ECR Filing Support",
    description:
      "Preparation and submission of Electronic Challan-cum-Return (ECR) with accurate PF, EPS, and EDLI contribution breakdowns.",
  },
  {
    code: "PF-04",
    name: "PF Challan Preparation & Payment Coordination",
    description:
      "Monthly PF challan computation and coordination for timely payment before the 15th of each month.",
  },
  {
    code: "PF-05",
    name: "EPF Compliance & Documentation",
    description:
      "Maintenance of Form 3A, 6A, member registers, and annual contribution statements.",
  },
  {
    code: "PF-06",
    name: "EPFO Notice & Query Assistance",
    description:
      "Support for responding to EPFO inspection notices, demand notices, and member grievances.",
  },
];

const esicServices = [
  {
    code: "ESI-01",
    name: "ESIC Establishment Registration Assistance",
    description:
      "Employer registration on ESIC portal and sub-code allocation for branch establishments.",
  },
  {
    code: "ESI-02",
    name: "Employee Registration & IP Number Assistance",
    description:
      "Registration of eligible employees and generation of Insurance Pehchan (IP) numbers for ESIC benefits.",
  },
  {
    code: "ESI-03",
    name: "Monthly ESI Contribution Support",
    description:
      "Computation of ESI contributions for eligible employees based on gross salary and filing on the ESIC portal.",
  },
  {
    code: "ESI-04",
    name: "ESIC Challan Preparation & Payment Coordination",
    description:
      "Monthly ESIC challan preparation and coordination for payment before the 21st of each month.",
  },
  {
    code: "ESI-05",
    name: "Employee Records & Compliance Management",
    description:
      "Maintenance of Form 1 (Declaration), accident books, inspection registers, and half-yearly returns.",
  },
  {
    code: "ESI-06",
    name: "ESIC Notice & Query Assistance",
    description:
      "Assistance in responding to ESIC inspection notices, demand letters, and benefit-related employee queries.",
  },
];

export default function EPFOESICServices({ onOpenServiceForm }) {
  return (
    <section id="epfo-esic" className="section section-alt">
      <div className="container">
        <div className="section-head-block">
          <span className="section-tag">03 / STATUTORY LABOUR COMPLIANCE</span>
          <h2 className="section-heading">
            EPFO &amp; ESIC Services — Labour Law Compliance
          </h2>
          <p className="section-lead">
            End-to-end provident fund and employee state insurance compliance
            support for employers, startups, and growing businesses.
          </p>
        </div>

        <div className="grid-2 epfo-overview-grid">
          <div className="epfo-overview-card epfo-card-theme">
            <div className="epfo-card-head">
              <div className="epfo-icon-wrap">
                <Shield size={20} strokeWidth={1.75} />
              </div>
              <div>
                <span className="epfo-pillar-eyebrow">PROVIDENT FUND ARCHITECTURE</span>
                <h3>EPFO — Employees&apos; Provident Fund Organisation</h3>
              </div>
            </div>
            <div className="epfo-telemetry-strip">
              <div className="epfo-stat-pill"><Users size={13} /><span>20+ Employees</span></div>
              <div className="epfo-stat-pill"><span>12% + 12% Contribution</span></div>
              <div className="epfo-stat-pill"><CalendarClock size={13} /><span>Due 15th Monthly</span></div>
            </div>
            <ul className="epfo-overview-list">
              <li><CheckCircle2 size={14} /><span>Statutory body under Ministry of Labour</span></li>
              <li><CheckCircle2 size={14} /><span>Mandatory for establishments with 20+ employees</span></li>
              <li><CheckCircle2 size={14} /><span>PF contribution: 12% employee + 12% employer (on basic + DA)</span></li>
              <li><CheckCircle2 size={14} /><span>Covers retirement corpus, insurance (EDLI), and pension (EPS)</span></li>
              <li><CheckCircle2 size={14} /><span>Managed via EPFO Unified Portal</span></li>
            </ul>
          </div>

          <div className="epfo-overview-card esic-card-theme">
            <div className="epfo-card-head">
              <div className="epfo-icon-wrap esic-icon">
                <Heart size={20} strokeWidth={1.75} />
              </div>
              <div>
                <span className="epfo-pillar-eyebrow">EMPLOYEE WELFARE &amp; MEDICAL</span>
                <h3>ESIC — Employees&apos; State Insurance Corporation</h3>
              </div>
            </div>
            <div className="epfo-telemetry-strip">
              <div className="epfo-stat-pill"><Users size={13} /><span>Wage ≤ ₹21,000/mo</span></div>
              <div className="epfo-stat-pill"><span>0.75% + 3.25% Contribution</span></div>
              <div className="epfo-stat-pill"><CalendarClock size={13} /><span>Due 21st Monthly</span></div>
            </div>
            <ul className="epfo-overview-list">
              <li><CheckCircle2 size={14} /><span>Social security scheme for employees earning ≤ ₹21,000/month</span></li>
              <li><CheckCircle2 size={14} /><span>ESI contribution: 0.75% employee + 3.25% employer</span></li>
              <li><CheckCircle2 size={14} /><span>Provides medical, sickness, maternity, and disablement benefits</span></li>
              <li><CheckCircle2 size={14} /><span>Managed via ESIC portal with IP number for each employee</span></li>
            </ul>
          </div>
        </div>

        <div className="epfo-group">
          <div className="epfo-group-head">
            <Shield size={18} strokeWidth={1.75} className="epfo-head-icon" />
            <h3>EPFO Services — Dedicated Enquiry Desk</h3>
          </div>

          <div className="grid-3">
            {epfoServices.map((service) => (
              <div key={service.name} className="epfo-service-card">
                <div className="epfo-service-code">{service.code}</div>
                <h4 className="epfo-service-title">{service.name}</h4>
                <p className="epfo-service-desc">{service.description}</p>
                <button
                  type="button"
                  className="epfo-service-btn"
                  onClick={() => onOpenServiceForm(service.name)}
                >
                  <span>Enquire for this service</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="epfo-group">
          <div className="epfo-group-head">
            <Heart size={18} strokeWidth={1.75} className="epfo-head-icon" />
            <h3>ESIC Services — Dedicated Enquiry Desk</h3>
          </div>

          <div className="grid-3">
            {esicServices.map((service) => (
              <div key={service.name} className="epfo-service-card esic-service-card">
                <div className="epfo-service-code esic-code">{service.code}</div>
                <h4 className="epfo-service-title">{service.name}</h4>
                <p className="epfo-service-desc">{service.description}</p>
                <button
                  type="button"
                  className="epfo-service-btn"
                  onClick={() => onOpenServiceForm(service.name)}
                >
                  <span>Enquire for this service</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="epfo-compliance-note">
          <strong>Statutory Compliance Notice:</strong> EPFO and ESIC
          registrations and filings are mandatory under the Employees&apos;
          Provident Funds and Miscellaneous Provisions Act, 1952, and the
          Employees&apos; State Insurance Act, 1948. Penalty and interest apply
          on delays. FINAXIS provides documentation, coordination, and support services.
        </div>
      </div>
    </section>
  );
}
