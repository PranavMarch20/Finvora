import React from 'react';
import { FileKey, RefreshCw, Usb, Settings, HelpCircle, ArrowRight, ShieldCheck, AlertTriangle, Lock } from 'lucide-react';

const INFO_CARDS = [
  {
    id: 1,
    title: 'What is a DSC?',
    body: 'A Digital Signature Certificate is a secure digital key issued by a licensed Certifying Authority (CA) under the IT Act, 2000. It verifies your identity and enables legally valid electronic signatures on official documents.'
  },
  {
    id: 2,
    title: 'USB Cryptographic Token',
    body: 'The DSC private key is stored on a USB hardware token (eToken/dongle). The token requires a PIN to access and cannot be copied, ensuring only the authorised holder can use it.'
  },
  {
    id: 3,
    title: 'Where is it used?',
    body: 'GST Portal (GSTN), MCA/ROC Portal, Income Tax Department portal, EPFO, government e-Tendering portals, and other government e-services.'
  },
  {
    id: 4,
    title: 'PIN & Security',
    body: 'Your token PIN is known only to you. We never ask for or store your DSC PIN, OTP, or passwords. Token operations require physical possession of the USB device.'
  }
];

const STEPS = [
  {
    num: 1,
    title: 'Submit Application',
    desc: 'Provide identity documents (PAN, Aadhaar) and photograph for Class 3 DSC.'
  },
  {
    num: 2,
    title: 'CA Verification',
    desc: 'Licensed Certifying Authority verifies your documents (video-based KYC or in-person).'
  },
  {
    num: 3,
    title: 'Certificate Issuance',
    desc: 'CA issues DSC valid for 1 or 2 years, downloaded or pre-loaded on token.'
  },
  {
    num: 4,
    title: 'Token Delivery',
    desc: 'USB cryptographic token is delivered with certificate and driver software.'
  },
  {
    num: 5,
    title: 'Installation & Configuration',
    desc: 'Install drivers, configure the token, and set your personal PIN.'
  }
];

const DSC_SERVICES = [
  {
    name: 'New DSC Application Assistance',
    desc: 'We guide you through the complete application process for a Class 3 DSC with a licensed Certifying Authority, including document preparation and CA coordination.',
    Icon: FileKey
  },
  {
    name: 'DSC Renewal Assistance',
    desc: 'Timely renewal of existing DSC before expiry to avoid disruptions in portal access and compliance filings.',
    Icon: RefreshCw
  },
  {
    name: 'USB DSC Token Procurement',
    desc: 'Assistance in procuring a compatible USB cryptographic token (eToken) from authorised sources for new certificate loading.',
    Icon: Usb
  },
  {
    name: 'DSC Installation & Configuration',
    desc: 'Step-by-step guidance for token driver installation, certificate configuration, and browser/portal setup on Windows systems.',
    Icon: Settings
  },
  {
    name: 'DSC Usage Guidance & Technical Support',
    desc: 'Practical support for digitally signing GST returns, MCA filings, ITR verification, and e-tender documents using your token and PIN.',
    Icon: HelpCircle
  }
];

function DscArchitectureDiagram() {
  return (
    <div className="dsc-visual-diagram" aria-label="USB Cryptographic Token and Government Portals Diagram">
      <div className="dsc-diagram-top">
        <span className="dsc-diagram-badge"><Lock size={12} /> FIPS 140-2 HARDWARE SECURITY</span>
        <span className="dsc-diagram-tag">CLASS 3 DSC ECOSYSTEM</span>
      </div>
      <div className="dsc-diagram-flow">
        <div className="dsc-token-schematic">
          <svg width="68" height="40" viewBox="0 0 68 40" fill="none" aria-hidden="true">
            <rect x="2" y="10" width="16" height="20" rx="2" fill="#C5A253" />
            <rect x="6" y="14" width="5" height="4" rx="0.5" fill="#091E16" />
            <rect x="6" y="22" width="5" height="4" rx="0.5" fill="#091E16" />
            <rect x="18" y="6" width="48" height="28" rx="6" fill="#174E38" stroke="#C5A253" strokeWidth="1.2" />
            <circle cx="54" cy="20" r="3" fill="#8CC4A1" />
            <path d="M27 16H43M27 24H39" stroke="#F9F7F2" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div>
            <div className="dsc-schematic-title">USB eToken + User PIN</div>
            <div className="dsc-schematic-sub">Private key never leaves hardware</div>
          </div>
        </div>
        <div className="dsc-portal-chips">
          <span>GSTN Portal</span>
          <span>MCA / ROC</span>
          <span>Income Tax</span>
          <span>EPFO</span>
          <span>e-Tendering</span>
        </div>
      </div>
    </div>
  );
}

export default function DSCTokenServices({ onOpenServiceForm }) {
  return (
    <section id="dsc-token" className="section section-white">
      <div className="container">
        <div className="dsc-hero-split">
          <div className="section-head-block" style={{ marginBottom: 0 }}>
            <span className="section-tag">03 / DIGITAL IDENTITY &amp; SIGNING</span>
            <h2 className="section-heading">
              DSC Token Services — Digital Signature Certificates
            </h2>
            <p className="section-lead">
              A Digital Signature Certificate (DSC) is an encrypted digital identity stored on a USB
              cryptographic token. It authenticates signatories and signs statutory filings on
              GST, MCA, Income Tax, EPFO, and government e-Tendering platforms with legally valid electronic signatures.
            </p>
          </div>
          <DscArchitectureDiagram />
        </div>

        <div className="dsc-part-header">
          <span className="dsc-part-label">Part 01</span>
          <h3 className="dsc-part-title">What is a DSC Token?</h3>
        </div>

        <div className="grid-2 dsc-info-grid">
          {INFO_CARDS.map((card) => (
            <div key={card.id} className="dsc-info-card">
              <div className="dsc-info-num">{String(card.id).padStart(2, '0')}</div>
              <h4 className="dsc-info-title">{card.title}</h4>
              <p className="dsc-info-body">{card.body}</p>
            </div>
          ))}
        </div>

        <div className="dsc-part-header">
          <span className="dsc-part-label">Part 02</span>
          <h3 className="dsc-part-title">How to Obtain a DSC from a Licensed Certifying Authority</h3>
        </div>

        <div className="dsc-timeline-horizontal">
          {STEPS.map((step) => (
            <div key={step.num} className="dsc-step-card">
              <div className="dsc-step-circle">{String(step.num).padStart(2, '0')}</div>
              <h4 className="dsc-step-title">{step.title}</h4>
              <p className="dsc-step-desc">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="dsc-part-header">
          <span className="dsc-part-label">Part 03</span>
          <h3 className="dsc-part-title">Our DSC Services</h3>
        </div>

        <div className="dsc-services-grid">
          {DSC_SERVICES.map((svc) => {
            const Icon = svc.Icon;
            return (
              <div key={svc.name} className="dsc-service-card">
                <div className="dsc-service-icon-box">
                  <Icon size={18} strokeWidth={1.75} />
                </div>
                <h4 className="dsc-service-title">{svc.name}</h4>
                <p className="dsc-service-desc">{svc.desc}</p>
                <button
                  type="button"
                  className="dsc-service-btn"
                  onClick={() => onOpenServiceForm(svc.name)}
                >
                  <span>Enquire for this service</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="dsc-disclaimer-box">
          <div className="dsc-disclaimer-head">
            <AlertTriangle size={18} />
            <span>Regulatory &amp; Security Notice (IT Act, 2000)</span>
          </div>
          <p className="dsc-disclaimer-text">
            Digital Signature Certificates are issued exclusively by licensed Certifying Authorities (CAs) appointed under the Information Technology Act, 2000. FINAXIS provides application assistance, coordination, and guidance only. We do not issue DSC certificates ourselves. We never request, store, or access DSC token PINs, OTPs, passwords, or private keys. All signing operations are performed solely by the token holder using their personal PIN.
          </p>
        </div>

        <div className="dsc-cta-bar">
          <div className="dsc-cta-meta">
            <ShieldCheck size={20} />
            <div>
              <div className="dsc-cta-title">Need a new Class 3 DSC or token setup?</div>
              <div className="dsc-cta-sub">Complete CA coordination and installation guidance without sharing PINs or passwords.</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => onOpenServiceForm('New DSC Application Assistance')}
          >
            <span>Enquire about DSC Services</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
