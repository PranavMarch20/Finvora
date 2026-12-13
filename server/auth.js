import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { MongoClient } from 'mongodb';
import { DatabaseSync } from 'node:sqlite';
import { getMigrations } from 'better-auth/db/migration';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { isSmtpConfigured } from './services/mailer.js';
import {
  sendOtpEmail,
  sendPasswordChangedEmail,
  sendPasswordResetLinkEmail,
  sendSecurityNotificationEmail,
  sendWelcomeEmail
} from './services/authEmails.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqliteFilePath = path.join(dataDir, 'auth.sqlite');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/finovara';
const BETTER_AUTH_SECRET =
  process.env.BETTER_AUTH_SECRET || 'finovara-better-auth-secret-key-32chars-minimum-for-security';
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL || 'http://localhost:5000';
const CLIENT_ORIGIN = String(process.env.CLIENT_ORIGIN || 'http://localhost:3055').replace(/\/$/, '');

const googleClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
const googleClientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();
export const isGoogleConfigured = Boolean(
  googleClientId &&
  googleClientSecret &&
  !googleClientId.includes('your_') &&
  !googleClientId.includes('dummy') &&
  !googleClientSecret.includes('your_') &&
  !googleClientSecret.includes('dummy')
);

let databaseConfig;
let mongoDbRef = null;
let authDbDriver = 'SQLite (Local)';

try {
  const mongoClient = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
  await mongoClient.connect();
  let supportsTransactions = false;
  try {
    const hello = await mongoClient.db().admin().command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  mongoDbRef = mongoClient.db();
  databaseConfig = mongodbAdapter(mongoDbRef, {
    client: mongoClient,
    transaction: supportsTransactions
  });
  authDbDriver = 'MongoDB';
  console.log(`✅ Better Auth initialized with MongoDB adapter (transactions: ${supportsTransactions}):`, MONGODB_URI);
} catch (err) {
  authDbDriver = 'SQLite (Fallback)';
  console.warn(`⚠️  MongoDB not available for Better Auth (${err.message}). Using SQLite fallback: ${sqliteFilePath}`);
  const sqliteDb = new DatabaseSync(sqliteFilePath);
  databaseConfig = sqliteDb;
}

const socialProviders = {};
if (isGoogleConfigured) {
  socialProviders.google = {
    clientId: googleClientId,
    clientSecret: googleClientSecret,
    prompt: 'select_account'
  };
}

const trustedOrigins = Array.from(
  new Set([
    CLIENT_ORIGIN,
    'http://localhost:3055',
    'http://127.0.0.1:3055',
    'http://localhost:5000',
    'http://127.0.0.1:5000'
  ])
);

const failedEmailRequests = new WeakMap();

const EMAIL_DISPATCH_PATHS = new Set([
  '/email-otp/send-verification-otp',
  '/email-otp/request-password-reset',
  '/forget-password/email-otp',
  '/send-verification-email',
  '/request-password-reset'
]);

const strictDeliveryError = () =>
  new APIError('SERVICE_UNAVAILABLE', {
    message: 'Verification email could not be delivered right now. Please try again later or sign in with your password.'
  });

export const auth = betterAuth({
  appName: 'FINAXIS',
  secret: BETTER_AUTH_SECRET,
  baseURL: BETTER_AUTH_URL,
  database: databaseConfig,
  trustedOrigins,
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-forwarded-for', 'x-real-ip']
    }
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh session daily
    freshAge: 60 * 15 // 15-minute fresh window for sensitive actions
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      '/sign-in/email': { window: 60, max: 8 },
      '/sign-in/email-otp': { window: 60, max: 6 },
      '/email-otp/send-verification-otp': { window: 60, max: 3 },
      '/email-otp/request-password-reset': { window: 60, max: 3 },
      '/email-otp/reset-password': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 6 },
      '/change-password': { window: 60, max: 5 }
    }
  },
  account: {
    encryptOAuthTokens: true,
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
      requireLocalEmailVerified: true
    }
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: isSmtpConfigured(),
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: !isSmtpConfigured(),
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }, request) {
      try {
        await sendPasswordResetLinkEmail({ user, url });
      } catch {
        if (request) failedEmailRequests.set(request, true);
        throw strictDeliveryError();
      }
    },
    async onPasswordReset({ user }) {
      await sendPasswordChangedEmail({ user, source: 'password recovery' }).catch(() => {});
    },
    async onExistingUserSignUp({ user }) {
      await sendSecurityNotificationEmail({
        user,
        eventTitle: 'Sign-Up Attempt with Existing Email',
        eventDetails:
          'Someone attempted to register a new FINAXIS Client Portal account using your email address. Because your account already exists, the attempt was blocked.'
      }).catch(() => {});
    }
  },
  emailVerification: {
    sendOnSignUp: isSmtpConfigured(),
    sendOnSignIn: false,
    autoSignInAfterVerification: true,
    expiresIn: 900,
    async afterEmailVerification(user) {
      await sendWelcomeEmail({ user }).catch(() => {});
    }
  },
  socialProviders,
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      storeOTP: 'hashed',
      disableSignUp: false,
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: isSmtpConfigured(),
      rateLimit: {
        window: 60,
        max: 3
      },
      async sendVerificationOTP({ email, otp, type }, endpointCtx) {
        try {
          await sendOtpEmail({ email, otp, type });
        } catch {
          if (endpointCtx?.request) failedEmailRequests.set(endpointCtx.request, true);
          throw strictDeliveryError();
        }
      }
    })
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (user?.emailVerified && isSmtpConfigured()) {
            await sendWelcomeEmail({ user }).catch(() => {});
          }
        }
      }
    },
    account: {
      create: {
        after: async (account, ctx) => {
          if (!account || account.providerId === 'credential' || !isSmtpConfigured()) return;
          try {
            const user = await ctx?.context?.internalAdapter?.findUserById?.(account.userId);
            if (user?.email) {
              await sendSecurityNotificationEmail({
                user,
                eventTitle: `${String(account.providerId).toUpperCase()} Sign-In Linked`,
                eventDetails: `Your FINAXIS Client Portal account was connected with ${account.providerId} authentication.`
              });
            }
          } catch {
            // Best-effort notification
          }
        }
      }
    }
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (EMAIL_DISPATCH_PATHS.has(ctx.path) && !isSmtpConfigured()) {
        throw strictDeliveryError();
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.request && failedEmailRequests.has(ctx.request)) {
        failedEmailRequests.delete(ctx.request);
        throw strictDeliveryError();
      }
      if (ctx.path === '/change-password' && ctx.context?.session?.user) {
        const returned = ctx.context?.returned;
        if (!(returned instanceof Error)) {
          await sendPasswordChangedEmail({
            user: ctx.context.session.user,
            source: 'account security settings'
          }).catch(() => {});
        }
      }
    })
  },
  onAPIError: {
    errorURL: `${CLIENT_ORIGIN}/`
  }
});

if (authDbDriver.startsWith('SQLite')) {
  try {
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
    console.log('✅ Better Auth SQLite schema ready.');
  } catch (migErr) {
    console.error('Better Auth migration warning:', migErr.message);
  }
}

export { authDbDriver };
