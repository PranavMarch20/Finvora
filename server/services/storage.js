import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import AdminUser from '../models/AdminUser.js';
import AdminSession from '../models/AdminSession.js';
import Enquiry from '../models/Enquiry.js';
import Customer from '../models/Customer.js';
import DocumentRecord from '../models/DocumentRecord.js';
import ServiceCatalog from '../models/ServiceCatalog.js';
import AdminTask from '../models/AdminTask.js';
import AdminNotification from '../models/AdminNotification.js';
import AuditLog from '../models/AuditLog.js';
import BusinessSettings from '../models/BusinessSettings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const dataDir = path.join(__dirname, '../data');
export const privateUploadsDir = path.join(__dirname, '../private_uploads');

export function ensureStorageDirs() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(privateUploadsDir)) fs.mkdirSync(privateUploadsDir, { recursive: true });
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function readJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonFile(filePath, data) {
  ensureStorageDirs();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function normalizeDoc(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') return doc.toObject();
  return { ...doc };
}

function matchesQuery(item, query = {}) {
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined) continue;
    const itemVal = item?.[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      if ('$ne' in v && itemVal === v.$ne) return false;
      if ('$in' in v && !v.$in.includes(itemVal)) return false;
    } else if (itemVal !== v) {
      return false;
    }
  }
  return true;
}

function createStore(Model, jsonFileName, keyField) {
  const filePath = path.join(dataDir, jsonFileName);

  return {
    async findAll(query = {}, sortObj = { createdAt: -1 }) {
      if (isMongoReady()) {
        try {
          const docs = await Model.find(query).sort(sortObj).lean();
          return docs;
        } catch (err) {
          console.warn(`Mongo read fallback (${jsonFileName}):`, err.message);
        }
      }
      const list = readJsonFile(filePath).filter((item) => matchesQuery(item, query));
      const [sortKey, sortDir] = Object.entries(sortObj || { createdAt: -1 })[0] || ['createdAt', -1];
      return list.sort((a, b) => {
        const av = a[sortKey] ? new Date(a[sortKey]).getTime() || String(a[sortKey]) : 0;
        const bv = b[sortKey] ? new Date(b[sortKey]).getTime() || String(b[sortKey]) : 0;
        if (av === bv) return 0;
        return sortDir < 0 ? (bv > av ? 1 : -1) : (av > bv ? 1 : -1);
      });
    },

    async findOne(query = {}) {
      if (isMongoReady()) {
        try {
          return await Model.findOne(query).lean();
        } catch (err) {
          console.warn(`Mongo findOne fallback (${jsonFileName}):`, err.message);
        }
      }
      const list = readJsonFile(filePath);
      return list.find((item) => matchesQuery(item, query)) || null;
    },

    async create(payload) {
      if (isMongoReady()) {
        try {
          const doc = new Model(payload);
          const saved = await doc.save();
          return normalizeDoc(saved);
        } catch (err) {
          console.warn(`Mongo create fallback (${jsonFileName}):`, err.message);
        }
      }
      const list = readJsonFile(filePath);
      const record = { ...payload, createdAt: payload.createdAt || new Date().toISOString() };
      list.unshift(record);
      writeJsonFile(filePath, list);
      return record;
    },

    async updateOne(keyVal, updates) {
      const nextUpdates = { ...updates, updatedAt: new Date().toISOString() };
      if (isMongoReady()) {
        try {
          const updated = await Model.findOneAndUpdate(
            { [keyField]: keyVal },
            { $set: nextUpdates },
            { new: true }
          ).lean();
          if (updated) return updated;
        } catch (err) {
          console.warn(`Mongo update fallback (${jsonFileName}):`, err.message);
        }
      }
      const list = readJsonFile(filePath);
      const idx = list.findIndex((item) => item[keyField] === keyVal);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...nextUpdates };
      writeJsonFile(filePath, list);
      return list[idx];
    },

    async deleteOne(keyVal) {
      if (isMongoReady()) {
        try {
          const res = await Model.deleteOne({ [keyField]: keyVal });
          if (res.deletedCount > 0) return true;
        } catch (err) {
          console.warn(`Mongo delete fallback (${jsonFileName}):`, err.message);
        }
      }
      const list = readJsonFile(filePath);
      const next = list.filter((item) => item[keyField] !== keyVal);
      if (next.length === list.length) return false;
      writeJsonFile(filePath, next);
      return true;
    },

    async count(query = {}) {
      if (isMongoReady()) {
        try {
          return await Model.countDocuments(query);
        } catch {
          // fallback below
        }
      }
      return readJsonFile(filePath).filter((item) => matchesQuery(item, query)).length;
    }
  };
}

export const stores = {
  admins: createStore(AdminUser, 'admins.json', 'adminId'),
  sessions: createStore(AdminSession, 'admin_sessions.json', 'sessionId'),
  enquiries: createStore(Enquiry, 'enquiries.json', 'referenceId'),
  customers: createStore(Customer, 'customers.json', 'customerId'),
  documents: createStore(DocumentRecord, 'documents.json', 'documentId'),
  catalogs: createStore(ServiceCatalog, 'service_catalog.json', 'catalogKey'),
  tasks: createStore(AdminTask, 'tasks.json', 'taskId'),
  notifications: createStore(AdminNotification, 'notifications.json', 'notificationId'),
  auditLogs: createStore(AuditLog, 'audit_logs.json', 'auditId'),
  settings: createStore(BusinessSettings, 'business_settings.json', 'settingsKey')
};

export function createId(prefix) {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ts}-${rnd}`;
}
