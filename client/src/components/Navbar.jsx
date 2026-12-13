import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  User,
  LogOut,
  Sparkles,
  Calculator,
  BookOpen,
  ShieldCheck,
  FileKey,
  Layers,
  FileText,
  Settings
} from 'lucide-react';
import defaultAvatar from '../assets/default-avatar.png';

function FinaxisLogoMark() {
  return (
    <svg width="38" height="38" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#091E16" />
      <rect x="2" y="2" width="44" height="44" rx="8.5" stroke="#C5A253" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M13 12H35V17H19V22H31V27H19V36H13V12Z" fill="#F9F7F2" />
      <rect x="27" y="31" width="9" height="5" rx="1.5" fill="#C5A253" />
    </svg>
  );
}

export default function Navbar({
  onOpenEnquiry,
  onOpenAuth,
  onOpenAccount,
  session,
  onSignOut,
  publicSettings
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // 'services' | 'calculators' | 'others' | null
  const [mobileSubmenu, setMobileSubmenu] = useState(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const navRef = useRef(null);
  const mobileToggleRef = useRef(null);
  const userDropdownRef = useRef(null);
  const closeTimerRef = useRef(null);

  const handleDropdownEnter = (key) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenDropdown(key);
  };

  const handleDropdownLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 180);
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 18);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setOpenDropdown(null);
      }
      if (!userDropdownRef.current?.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (userDropdownOpen) setUserDropdownOpen(false);
      if (openDropdown) setOpenDropdown(null);
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        setMobileSubmenu(null);
        window.requestAnimationFrame(() => mobileToggleRef.current?.focus());
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown, mobileMenuOpen, userDropdownOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  const serviceLinks = [
    { label: 'Core Services Directory', desc: 'Accounting, Tax, GST & MIS', href: '#services', icon: BookOpen },
    { label: 'EPFO & ESIC Compliance', desc: 'PF ECR, UAN, ESIC & Challans', href: '#epfo-esic', icon: ShieldCheck },
    { label: 'DSC Token Services', desc: 'Class 3 DSC & USB eToken Desk', href: '#dsc-token', icon: FileKey },
    { label: 'Certificates & Audit Packs', desc: 'CMA Data, Net Worth & Attestation', href: '#certificates', icon: Layers }
  ];

  const calculatorLinks = [
    { label: 'GST Calculator', desc: 'Inclusive & exclusive CGST / SGST breakdown', href: '#gst-calculator' },
    { label: 'Income Tax Calculator', desc: 'FY 2024–25 & 2025–26 Old vs New Regime', href: '#income-tax-calculator' }
  ];

  const secondaryLinks = [
    { label: 'Who We Serve', href: '#customers' },
    { label: '4-Stage Process', href: '#process' },
    { label: 'Operating Controls', href: '#controls' },
    { label: 'FAQs', href: '#faqs' }
  ];

  const closeAllMenus = () => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setMobileSubmenu(null);
  };

  const firmName = publicSettings?.firmName === 'FINOVARA' ? 'FINAXIS' : (publicSettings?.firmName || 'FINAXIS');
  const firmSubtitle = publicSettings?.firmSubtitle || 'FINANCE & BUSINESS ADVISORY';

  return (
    <>
      <div className="top-banner">
        <div className="container top-banner-content">
          <div className="banner-service-text">
            <span>ACCOUNTING</span>
            <span className="dot">◆</span>
            <span>TAXATION</span>
            <span className="dot">◆</span>
            <span>STATUTORY COMPLIANCE</span>
            <span className="dot">◆</span>
            <span>BUSINESS ADVISORY</span>
          </div>
          <div className="banner-location">
            <span className="location-pill">
              {publicSettings?.serviceArea || 'Noida · Delhi NCR · Remote across India'}
            </span>
          </div>
        </div>
      </div>

      <header className={`site-header ${isScrolled ? 'scrolled' : ''}`}>
        <div className="container header-content">
          <a href="#overview" className="brand-logo" aria-label="FINAXIS Home">
            <FinaxisLogoMark />
            <div className="logo-text-block">
              <span className="brand-name">{firmName}</span>
              <span className="brand-tagline">{firmSubtitle}</span>
            </div>
          </a>

          <nav ref={navRef} className="desktop-nav" aria-label="Main Navigation">
            <a href="#overview" className="nav-item">Overview</a>

            <div
              className={`desktop-others ${openDropdown === 'services' ? 'is-open' : ''}`}
              onMouseEnter={() => handleDropdownEnter('services')}
              onMouseLeave={handleDropdownLeave}
            >
              <button
                type="button"
                className="nav-item nav-dropdown-trigger"
                aria-haspopup="menu"
                aria-expanded={openDropdown === 'services'}
                onClick={() => setOpenDropdown(openDropdown === 'services' ? null : 'services')}
              >
                <span>Services</span>
                <ChevronDown size={14} className="nav-dropdown-icon" aria-hidden="true" />
              </button>
              <div className="desktop-others-menu desktop-rich-menu" role="menu">
                {serviceLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      className="desktop-rich-link"
                      role="menuitem"
                      onClick={closeAllMenus}
                    >
                      <span className="rich-link-icon"><Icon size={15} /></span>
                      <span>
                        <span className="rich-link-title">{item.label}</span>
                        <span className="rich-link-desc">{item.desc}</span>
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>

            <div
              className={`desktop-others ${openDropdown === 'calculators' ? 'is-open' : ''}`}
              onMouseEnter={() => handleDropdownEnter('calculators')}
              onMouseLeave={handleDropdownLeave}
            >
              <button
                type="button"
                className="nav-item nav-dropdown-trigger"
                aria-haspopup="menu"
                aria-expanded={openDropdown === 'calculators'}
                onClick={() => setOpenDropdown(openDropdown === 'calculators' ? null : 'calculators')}
              >
                <span>Calculators</span>
                <ChevronDown size={14} className="nav-dropdown-icon" aria-hidden="true" />
              </button>
              <div className="desktop-others-menu desktop-rich-menu" role="menu">
                {calculatorLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="desktop-rich-link"
                    role="menuitem"
                    onClick={closeAllMenus}
                  >
                    <span className="rich-link-icon"><Calculator size={15} /></span>
                    <span>
                      <span className="rich-link-title">{item.label}</span>
                      <span className="rich-link-desc">{item.desc}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <a href="#packages" className="nav-item">Packages</a>
            <a href="#contact" className="nav-item">Contact</a>

            <div
              className={`desktop-others ${openDropdown === 'others' ? 'is-open' : ''}`}
              onMouseEnter={() => handleDropdownEnter('others')}
              onMouseLeave={handleDropdownLeave}
            >
              <button
                type="button"
                className="nav-item nav-dropdown-trigger"
                aria-haspopup="menu"
                aria-expanded={openDropdown === 'others'}
                onClick={() => setOpenDropdown(openDropdown === 'others' ? null : 'others')}
              >
                <span>Governance</span>
                <ChevronDown size={14} className="nav-dropdown-icon" aria-hidden="true" />
              </button>
              <div className="desktop-others-menu" role="menu">
                {secondaryLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="desktop-others-link"
                    role="menuitem"
                    onClick={closeAllMenus}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </nav>

          <div className="header-actions">
            {session?.user ? (
              <div ref={userDropdownRef} className="user-nav-dropdown-wrap">
                <button
                  type="button"
                  className="btn-user-avatar"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-expanded={userDropdownOpen}
                  aria-label="User account menu"
                  title={`Signed in as ${session.user.name || session.user.email}`}
                >
                  <img
                    src={session.user.image || defaultAvatar}
                    alt={session.user.name || 'User'}
                    className="user-nav-avatar-img"
                  />
                  <span className="user-nav-name">
                    {session.user.name ? session.user.name.split(' ')[0] : 'Client'}
                  </span>
                  <ChevronDown size={14} className={`user-nav-chevron ${userDropdownOpen ? 'is-open' : ''}`} />
                </button>

                {userDropdownOpen && (
                  <div className="user-dropdown-menu animate-fade-in" role="menu">
                    <div className="user-dropdown-header">
                      <div className="dropdown-user-name">{session.user.name || 'Advisory Client'}</div>
                      <div className="dropdown-user-email">{session.user.email}</div>
                      <span className="dropdown-verified-pill">
                        {session.user.emailVerified ? 'Verified Client' : 'Active Account'}
                      </span>
                    </div>
                    <div className="user-dropdown-separator" />
                    <button
                      type="button"
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        if (onOpenAccount) onOpenAccount('requests');
                      }}
                    >
                      <FileText size={14} />
                      <span>My Service Requests</span>
                    </button>
                    <button
                      type="button"
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        if (onOpenAccount) onOpenAccount('security');
                      }}
                    >
                      <Settings size={14} />
                      <span>Account &amp; Security</span>
                    </button>
                    <button
                      type="button"
                      className="user-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenEnquiry();
                      }}
                    >
                      <Sparkles size={14} />
                      <span>Book Consultation</span>
                    </button>
                    <div className="user-dropdown-separator" />
                    <button
                      type="button"
                      className="user-dropdown-item user-item-logout"
                      role="menuitem"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        if (onSignOut) onSignOut();
                      }}
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth && onOpenAuth('signin')}
                className="btn-auth-trigger"
                title="Sign in or create account"
              >
                <User size={15} />
                <span>Client Portal</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenEnquiry()}
              className="btn btn-forest btn-sm nav-cta-btn"
            >
              <span>Book Consultation</span>
            </button>

            <button
              ref={mobileToggleRef}
              type="button"
              className="mobile-toggle"
              onClick={() => {
                setMobileMenuOpen((isOpen) => !isOpen);
                setMobileSubmenu(null);
              }}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav id="mobile-navigation" className="mobile-menu-drawer animate-fade-in" aria-label="Mobile navigation">
            <div className="mobile-links-list">
              <a href="#overview" className="mobile-nav-link" onClick={closeAllMenus}>
                <span>Overview</span>
                <ChevronRight size={16} />
              </a>

              <div className="mobile-others">
                <button
                  type="button"
                  className="mobile-nav-link mobile-others-trigger"
                  onClick={() => setMobileSubmenu(mobileSubmenu === 'services' ? null : 'services')}
                >
                  <span>Services &amp; Compliance</span>
                  <ChevronDown size={16} className={`mobile-others-icon ${mobileSubmenu === 'services' ? 'is-open' : ''}`} />
                </button>
                {mobileSubmenu === 'services' && (
                  <div className="mobile-others-menu">
                    {serviceLinks.map((link) => (
                      <a key={link.href} href={link.href} className="mobile-other-link" onClick={closeAllMenus}>
                        <span>{link.label}</span>
                        <ChevronRight size={15} />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="mobile-others">
                <button
                  type="button"
                  className="mobile-nav-link mobile-others-trigger"
                  onClick={() => setMobileSubmenu(mobileSubmenu === 'calculators' ? null : 'calculators')}
                >
                  <span>Financial Calculators</span>
                  <ChevronDown size={16} className={`mobile-others-icon ${mobileSubmenu === 'calculators' ? 'is-open' : ''}`} />
                </button>
                {mobileSubmenu === 'calculators' && (
                  <div className="mobile-others-menu">
                    {calculatorLinks.map((link) => (
                      <a key={link.href} href={link.href} className="mobile-other-link" onClick={closeAllMenus}>
                        <span>{link.label}</span>
                        <ChevronRight size={15} />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <a href="#packages" className="mobile-nav-link" onClick={closeAllMenus}>
                <span>Packages &amp; Pricing</span>
                <ChevronRight size={16} />
              </a>
              <a href="#contact" className="mobile-nav-link" onClick={closeAllMenus}>
                <span>Contact Desk</span>
                <ChevronRight size={16} />
              </a>

              <div className="mobile-others">
                <button
                  type="button"
                  className="mobile-nav-link mobile-others-trigger"
                  onClick={() => setMobileSubmenu(mobileSubmenu === 'more' ? null : 'more')}
                >
                  <span>Governance &amp; FAQs</span>
                  <ChevronDown size={16} className={`mobile-others-icon ${mobileSubmenu === 'more' ? 'is-open' : ''}`} />
                </button>
                {mobileSubmenu === 'more' && (
                  <div className="mobile-others-menu">
                    {secondaryLinks.map((link) => (
                      <a key={link.href} href={link.href} className="mobile-other-link" onClick={closeAllMenus}>
                        <span>{link.label}</span>
                        <ChevronRight size={15} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mobile-menu-actions">
              {session?.user ? (
                <div className="mobile-user-card">
                  <div className="mobile-user-info">
                    <img src={session.user.image || defaultAvatar} alt={session.user.name || 'User'} className="user-nav-avatar-img" />
                    <div className="mobile-user-details">
                      <div className="mobile-user-name">{session.user.name || 'Advisory Client'}</div>
                      <div className="mobile-user-email">{session.user.email}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button
                      type="button"
                      className="btn btn-outline-white btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        closeAllMenus();
                        if (onOpenAccount) onOpenAccount('requests');
                      }}
                    >
                      My Requests
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-white btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        closeAllMenus();
                        if (onOpenAccount) onOpenAccount('security');
                      }}
                    >
                      Security
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-white btn-block btn-sm mt-2"
                    onClick={() => {
                      closeAllMenus();
                      if (onSignOut) onSignOut();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline-white btn-block"
                  onClick={() => {
                    closeAllMenus();
                    if (onOpenAuth) onOpenAuth('signin');
                  }}
                >
                  <User size={16} />
                  <span>Client Portal (Log In / Sign Up)</span>
                </button>
              )}

              <button
                type="button"
                className="btn btn-gold btn-block"
                onClick={() => {
                  closeAllMenus();
                  onOpenEnquiry();
                }}
              >
                Book Consultation
              </button>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
