import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Services from './components/Services';
import Packages from './components/Packages';
import HowItWorks from './components/HowItWorks';
import OperatingControls from './components/OperatingControls';
import TargetCustomers from './components/TargetCustomers';
import Certificates from './components/Certificates';
import EnquirySection from './components/EnquirySection';
import FAQSection from './components/FAQSection';
import Footer from './components/Footer';
import EnquiryModal from './components/EnquiryModal';
import LegalModal from './components/LegalModal';
import AuthModal from './components/AuthModal';
import ClientAccountModal from './components/ClientAccountModal';
import GSTCalculator from './components/GSTCalculator';
import IncomeTaxCalculator from './components/IncomeTaxCalculator';
import DSCTokenServices from './components/DSCTokenServices';
import EPFOESICServices from './components/EPFOESICServices';
import ServiceFormModal from './components/ServiceFormModal';
import AdminPortal from './admin/AdminPortal';
import { authClient } from './lib/auth-client';

export default function App() {
  const { data: session } = authClient.useSession();
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );

  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState({
    isOpen: false,
    mode: 'signin',
    error: '',
    email: ''
  });
  const [accountModalState, setAccountModalState] = useState({
    isOpen: false,
    tab: 'requests'
  });
  const [legalModalState, setLegalModalState] = useState({ isOpen: false, mode: 'privacy' });
  const [serviceFormModal, setServiceFormModal] = useState({ isOpen: false, serviceName: '' });

  const [catalogCategories, setCatalogCategories] = useState(null);
  const [catalogPackages, setCatalogPackages] = useState(null);
  const [publicSettings, setPublicSettings] = useState(null);

  const [formInitialValues, setFormInitialValues] = useState({
    fullName: '',
    email: '',
    businessType: '',
    serviceRequired: '',
    selectedPackage: ''
  });

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get('error');
    if (oauthError) {
      const errorMessage =
        oauthError === 'access_denied'
          ? 'Google sign-in was cancelled. You can try again or sign in with your email.'
          : 'Unable to complete authentication. Please try again or sign in with your email.';
      setAuthModalState({
        isOpen: true,
        mode: 'signin',
        error: errorMessage,
        email: ''
      });
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    }
  }, []);

  useEffect(() => {
    if (session?.user) {
      setFormInitialValues((prev) => ({
        ...prev,
        fullName: prev.fullName || session.user.name || '',
        email: prev.email || session.user.email || ''
      }));
    }
  }, [session]);

  useEffect(() => {
    let active = true;
    const loadPublicConfig = async () => {
      try {
        const [srvRes, pkgRes, setRes] = await Promise.all([
          fetch('/api/services'),
          fetch('/api/packages'),
          fetch('/api/settings/public')
        ]);
        if (!active) return;
        if (srvRes.ok) {
          const srvData = await srvRes.json();
          if (Array.isArray(srvData.categories) && srvData.categories.length > 0) {
            setCatalogCategories(srvData.categories);
          }
        }
        if (pkgRes.ok) {
          const pkgData = await pkgRes.json();
          if (Array.isArray(pkgData.packages) && pkgData.packages.length > 0) {
            setCatalogPackages(pkgData.packages);
          }
        }
        if (setRes.ok) {
          const setData = await setRes.json();
          if (setData.settings) setPublicSettings(setData.settings);
        }
      } catch {
        // Fallback to built-in catalog & defaults
      }
    };
    loadPublicConfig();
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  const navigateToAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToSite = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (isAdminRoute) {
    return <AdminPortal onBackToSite={navigateToSite} />;
  }

  const handleOpenServiceForm = (serviceName) => {
    setServiceFormModal({ isOpen: true, serviceName });
  };

  const handleSelectService = (category, serviceName) => {
    setServiceFormModal({ isOpen: true, serviceName: serviceName || 'General Advisory' });
  };

  const handleSelectPackage = (packageName, price) => {
    setFormInitialValues((prev) => ({
      ...prev,
      selectedPackage: `${packageName} (${price})`,
      serviceRequired:
        packageName === 'MIS & BUDGETING'
          ? 'Monthly MIS & Management Reports'
          : packageName === 'BUSINESS'
          ? 'Accounting & Bookkeeping + GST/TDS'
          : 'Accounting & Bookkeeping'
    }));
    const contactElem = document.getElementById('contact');
    if (contactElem) {
      contactElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCustomerType = (customerType) => {
    setFormInitialValues((prev) => ({
      ...prev,
      businessType: customerType
    }));
    const contactElem = document.getElementById('contact');
    if (contactElem) {
      contactElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenConsultModal = (customValues = {}) => {
    setFormInitialValues((prev) => ({
      ...prev,
      ...customValues
    }));
    setIsConsultModalOpen(true);
  };

  const handleOpenAuth = (mode = 'signin', email = '', error = '') => {
    setAuthModalState({ isOpen: true, mode, email, error });
  };

  const handleOpenAccount = (tab = 'requests') => {
    setAccountModalState({ isOpen: true, tab });
  };

  const handleSignOut = async () => {
    try {
      await authClient.signOut();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleOpenLegal = (mode = 'privacy') => {
    setLegalModalState({ isOpen: true, mode });
  };

  return (
    <div className="finaxis-app">
      <a href="#main-content" className="skip-link">Skip to main content</a>

      <Navbar
        onOpenEnquiry={() => handleOpenConsultModal()}
        onOpenAuth={handleOpenAuth}
        onOpenAccount={handleOpenAccount}
        session={session}
        onSignOut={handleSignOut}
        publicSettings={publicSettings}
      />

      <main id="main-content">
        <Hero
          onOpenEnquiry={() => handleOpenConsultModal()}
          onSelectService={handleSelectService}
        />

        <Services
          onSelectService={handleSelectService}
          categoriesData={catalogCategories}
        />

        <EPFOESICServices onOpenServiceForm={handleOpenServiceForm} />

        <DSCTokenServices onOpenServiceForm={handleOpenServiceForm} />

        <Packages
          onSelectPackage={handleSelectPackage}
          packagesData={catalogPackages}
        />

        <HowItWorks onOpenEnquiry={handleOpenConsultModal} />

        <OperatingControls />

        <TargetCustomers onSelectCustomerType={handleSelectCustomerType} />

        <Certificates onOpenEnquiry={handleOpenConsultModal} />

        <GSTCalculator />

        <IncomeTaxCalculator />

        <EnquirySection
          initialValues={formInitialValues}
          publicSettings={publicSettings}
          catalogCategories={catalogCategories}
        />

        <FAQSection onOpenEnquiry={handleOpenConsultModal} />
      </main>

      <Footer
        onOpenLegal={handleOpenLegal}
        onOpenAdminPortal={navigateToAdmin}
        publicSettings={publicSettings}
      />

      <EnquiryModal
        isOpen={isConsultModalOpen}
        onClose={() => setIsConsultModalOpen(false)}
        initialValues={formInitialValues}
      />

      <LegalModal
        isOpen={legalModalState.isOpen}
        mode={legalModalState.mode}
        onClose={() => setLegalModalState((prev) => ({ ...prev, isOpen: false }))}
      />

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        initialError={authModalState.error}
        initialEmail={authModalState.email}
        onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false, error: '' }))}
      />

      <ClientAccountModal
        isOpen={accountModalState.isOpen}
        initialTab={accountModalState.tab}
        session={session}
        onClose={() => setAccountModalState((prev) => ({ ...prev, isOpen: false }))}
        onOpenVerifyEmail={(targetEmail) => handleOpenAuth('verify', targetEmail, '')}
        onOpenEnquiry={() => handleOpenConsultModal()}
        onSignOut={handleSignOut}
      />

      <ServiceFormModal
        isOpen={serviceFormModal.isOpen}
        serviceName={serviceFormModal.serviceName}
        catalogCategories={catalogCategories}
        onClose={() => setServiceFormModal({ isOpen: false, serviceName: '' })}
      />
    </div>
  );
}
