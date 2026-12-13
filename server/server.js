import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { toNodeHandler } from 'better-auth/node';
import { auth, authDbDriver, isGoogleConfigured } from './auth.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import adminOperationsRoutes from './routes/adminOperationsRoutes.js';
import {
  createNotification,
  requireAdminAuth,
  requirePermission
} from './middleware/adminAuth.js';
import { isSmtpConfigured, sendMailSafely } from './services/mailer.js';
import { findForbiddenSecretKey } from './services/security.js';
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICE_CATEGORIES,
  linkOrCreateCustomer,
  seedInitialSystemData
} from './services/seed.js';
import { createId, ensureStorageDirs, stores } from './services/storage.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/finovara';

const allowedOrigins = [
  'http://localhost:3055',
  'http://127.0.0.1:3055',
  'http://localhost:5000',
  'http://127.0.0.1:5000'
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  })
);

const authHandler = toNodeHandler(auth);
app.all('/api/auth/*', (req, res, next) => {
  if (!req.headers['x-forwarded-for']) {
    req.headers['x-forwarded-for'] = req.ip || req.socket?.remoteAddress || '127.0.0.1';
  }
  return authHandler(req, res, next);
});

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

ensureStorageDirs();

let isMongoConnected = false;

mongoose
  .connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 2500
  })
  .then(async () => {
    isMongoConnected = true;
    console.log('✅ Connected to MongoDB successfully for Enquiries:', MONGODB_URI);
    await seedInitialSystemData();
  })
  .catch(async (err) => {
    isMongoConnected = false;
    console.warn(`⚠️  MongoDB connection unavailable for Enquiries (${err.message}).`);
    console.log('🔄 Automatic fallback active: Saving enquiries persistently to server/data/enquiries.json');
    await seedInitialSystemData();
  });

function generateReferenceId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `FNV-${timestamp}-${random}`;
}

app.use('/api/admin', adminAuthRoutes);
app.use('/api/admin', adminOperationsRoutes);

app.get('/api/auth-status', (req, res) => {
  res.json({
    emailPassword: true,
    emailOtp: isSmtpConfigured(),
    emailVerificationRequired: isSmtpConfigured(),
    googleAuth: isGoogleConfigured
  });
});

app.get('/api/health', async (req, res) => {
  res.json({
    status: 'online',
    firm: 'FINAXIS – Finance & Business Advisory',
    tagline: 'Clarity in your numbers. Confidence in your business.',
    database: isMongoConnected ? 'MongoDB (Connected)' : 'Fallback Persistent Store (Active)',
    authDatabase: authDbDriver,
    emailOtpEnabled: isSmtpConfigured(),
    googleAuthEnabled: isGoogleConfigured,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/settings/public', async (req, res) => {
  try {
    const s = await stores.settings.findOne({ settingsKey: 'primary' });
    res.json({
      success: true,
      settings: {
        firmName: s?.firmName === 'FINOVARA' ? 'FINAXIS' : (s?.firmName || 'FINAXIS'),
        firmSubtitle: s?.firmSubtitle || 'FINANCE & BUSINESS ADVISORY',
        tagline: s?.tagline || 'Clarity in your numbers. Confidence in your business.',
        serviceArea: s?.serviceArea || 'Noida · Delhi NCR · Remote support across India',
        contactEmail: s?.contactEmail || process.env.VITE_FINAXIS_EMAIL || process.env.VITE_FINOVARA_EMAIL || '',
        contactPhone: s?.contactPhone || process.env.VITE_FINAXIS_PHONE || process.env.VITE_FINOVARA_PHONE || '',
        businessHours: s?.businessHours || process.env.VITE_FINAXIS_HOURS || process.env.VITE_FINOVARA_HOURS || '',
        registeredAddress: s?.registeredAddress || '',
        enquiryEnabled: s ? Boolean(s.enquiryEnabled) : true,
        branding: s?.branding || { primaryColor: '#0F3325', accentColor: '#C5A253' }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Unable to load public settings.' });
  }
});

app.get('/api/services', async (req, res) => {
  try {
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const rawCategories = catalog?.categories?.length ? catalog.categories : DEFAULT_SERVICE_CATEGORIES;
    const categories = rawCategories
      .filter((c) => c.isActive !== false)
      .map((c) => ({
        id: c.categoryId,
        categoryId: c.categoryId,
        number: c.number,
        title: c.title,
        tagline: c.tagline,
        services: (c.services || [])
          .filter((s) => s.isActive !== false)
          .map((s) => ({
            serviceId: s.serviceId,
            name: s.name,
            description: s.description,
            startingPrice: s.startingPrice,
            formFields: Array.isArray(s.formFields) ? s.formFields : []
          }))
      }))
      .filter((c) => c.services.length > 0);

    res.json({
      title: '01 / SERVICES — Complete support across your business journey.',
      description: 'Services are grouped by customer need so visitors can quickly find the right support.',
      categories
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Unable to load service catalog.' });
  }
});

app.get('/api/packages', async (req, res) => {
  try {
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const rawPackages = catalog?.packages?.length ? catalog.packages : DEFAULT_PACKAGES;
    const packages = rawPackages
      .filter((p) => p.isActive !== false)
      .map((p) => ({
        id: p.packageId,
        packageId: p.packageId,
        name: p.name,
        price: p.price,
        startingPrice: p.price,
        period: p.period,
        billingPeriod: p.period,
        badge: p.badge,
        recommended: Boolean(p.recommended),
        tagline: p.tagline,
        features: p.features || [],
        suitableFor: p.suitableFor || ''
      }));

    res.json({
      title: '02 / PACKAGES & DELIVERY — Plans that fit your needs.',
      disclaimer:
        'Indicative starting prices; final fees depend on transaction volume, entity type, registrations, payroll headcount, complexity and agreed deliverables.',
      packages
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Unable to load packages.' });
  }
});

app.post('/api/enquiries', async (req, res) => {
  try {
    const settings = await stores.settings.findOne({ settingsKey: 'primary' });
    if (settings && settings.enquiryEnabled === false) {
      return res.status(503).json({
        success: false,
        error: 'Enquiry submissions are temporarily paused. Please reach out directly via our official contact details.'
      });
    }

    const {
      fullName,
      phone,
      email,
      businessType,
      serviceRequired,
      requirementDetails,
      selectedPackage,
      formType,
      serviceFormData
    } = req.body || {};

    if (!fullName || !phone || !email || !businessType || !serviceRequired || !requirementDetails) {
      return res.status(400).json({
        success: false,
        error:
          'Please fill in all required enquiry fields (Full name, phone, email, business type, service required, requirement / deadline).'
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address.'
      });
    }

    if (String(requirementDetails).trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a brief description of your requirement or deadline.'
      });
    }

    const forbiddenKey = findForbiddenSecretKey(serviceFormData) || findForbiddenSecretKey(req.body);
    if (forbiddenKey) {
      return res.status(400).json({
        success: false,
        error: 'Security policy forbids collecting DSC token PINs, private keys, OTPs, or passwords.'
      });
    }

    const referenceId = generateReferenceId();

    let authenticatedUser = null;
    try {
      const session = await auth.api.getSession({ headers: req.headers });
      if (session?.user) {
        authenticatedUser = session.user;
      }
    } catch {
      // Unauthenticated visitor
    }

    const customer = await linkOrCreateCustomer({
      fullName,
      email,
      phone,
      businessType
    });

    const nowIso = new Date().toISOString();
    const enquiryData = {
      referenceId,
      customerId: customer.customerId,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      email: String(email).trim().toLowerCase(),
      businessType: String(businessType).trim(),
      serviceRequired: String(serviceRequired).trim(),
      requirementDetails: String(requirementDetails).trim(),
      selectedPackage: selectedPackage || 'General Advisory',
      formType: formType || 'general',
      serviceFormData: serviceFormData || null,
      userId: authenticatedUser?.id || null,
      isClientAccount: Boolean(authenticatedUser),
      status: 'New Request',
      priority: 'Medium',
      assignedToId: null,
      assignedToName: 'Unassigned',
      isUnread: true,
      internalNotes: [],
      timeline: [
        {
          id: createId('TL'),
          action: 'Request Submitted',
          details: `Submitted via ${formType === 'service-specific' ? 'Service Form' : 'Consultation Form'} for ${String(serviceRequired).trim()}`,
          actorId: authenticatedUser?.id || 'visitor',
          actorName: String(fullName).trim(),
          timestamp: nowIso
        }
      ],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const savedItem = await stores.enquiries.create(enquiryData);

    await createNotification({
      type: formType === 'service-specific' ? 'new_request' : 'new_enquiry',
      title: `New Request: ${savedItem.serviceRequired}`,
      message: `${savedItem.fullName} (${savedItem.businessType}) submitted ${referenceId}.`,
      severity: 'info',
      linkSection: 'requests',
      linkTargetId: referenceId
    });

    const nextStepText =
      settings?.autoAcknowledgeMessage ||
      'Stage 01: Understand — Our advisory desk will reach out within 1 business day to confirm entity details, scope and timeline.';

    if (settings?.notifications?.customerAutoAckEmail !== false) {
      sendMailSafely({
        to: savedItem.email,
        subject: `FINAXIS Request Registered [${referenceId}]`,
        text: `Dear ${savedItem.fullName},\n\nThank you for reaching out to FINAXIS.\n\nReference ID: ${referenceId}\nService: ${savedItem.serviceRequired}\nStatus: New Request\n\nNext Step:\n${nextStepText}\n\nNote: For your security, please never share DSC PINs, OTPs, or portal passwords.\n\nWarm regards,\nFINAXIS Coordinated Service Desk`
      }).catch(() => {});
    }

    if (settings?.notifications?.emailOnNewRequest && settings?.notifications?.alertEmailRecipient) {
      sendMailSafely({
        to: settings.notifications.alertEmailRecipient,
        subject: `[FINAXIS Admin Alert] New Request ${referenceId} — ${savedItem.serviceRequired}`,
        text: `A new request (${referenceId}) was submitted by ${savedItem.fullName} (${savedItem.businessType}) for ${savedItem.serviceRequired}. Sign in to the Admin Portal to review.`
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message:
        'Thank you for consulting FINAXIS. Your enquiry has been registered under our Coordinated Service Desk.',
      referenceId,
      data: {
        referenceId: savedItem.referenceId,
        fullName: savedItem.fullName,
        email: savedItem.email,
        businessType: savedItem.businessType,
        serviceRequired: savedItem.serviceRequired,
        createdAt: savedItem.createdAt
      },
      nextStep: nextStepText
    });
  } catch (err) {
    console.error('Server error handling enquiry:', err);
    res.status(500).json({
      success: false,
      error:
        'An internal error occurred while processing your enquiry. Please try again or reach our desk directly.'
    });
  }
});

// Protected customer endpoint: returns only the signed-in customer's own requests (no internal notes)
app.get('/api/client/requests', async (req, res) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Please sign in to view your service requests.'
      });
    }

    const userEmail = String(session.user.email || '').trim().toLowerCase();
    const userId = session.user.id;
    const allRequests = await stores.enquiries.findAll({});
    const ownRequests = allRequests
      .filter((item) => item.userId === userId || (userEmail && String(item.email || '').toLowerCase() === userEmail))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map((item) => ({
        referenceId: item.referenceId,
        serviceRequired: item.serviceRequired,
        businessType: item.businessType,
        selectedPackage: item.selectedPackage,
        status: item.status || 'New Request',
        priority: item.priority || 'Medium',
        requirementDetails: item.requirementDetails,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      }));

    return res.json({
      success: true,
      count: ownRequests.length,
      requests: ownRequests
    });
  } catch (err) {
    console.error('Client requests fetch error:', err.message);
    return res.status(500).json({ success: false, error: 'Unable to load your service requests.' });
  }
});

// Secured: Customer enquiries are NEVER exposed publicly
app.get('/api/enquiries', requireAdminAuth, requirePermission('requests:read'), async (req, res) => {
  try {
    const enquiries = await stores.enquiries.findAll({});
    res.json({
      success: true,
      count: enquiries.length,
      enquiries
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🚀 FINAXIS Advisory API Server running on port ${PORT}`);
  console.log(`🌐 Base URL: http://localhost:${PORT}`);
  console.log(`🔒 Better Auth endpoints active under http://localhost:${PORT}/api/auth`);
  console.log(`🛡️  Admin Portal API protected under http://localhost:${PORT}/api/admin`);
});
