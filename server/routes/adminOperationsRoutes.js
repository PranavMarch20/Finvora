import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from '../models/Enquiry.js';
import {
  createNotification,
  recordAuditLog,
  requireAdminAuth,
  requirePermission
} from '../middleware/adminAuth.js';
import { sendMailSafely } from '../services/mailer.js';
import { isForbiddenDocumentName } from '../services/security.js';
import { linkOrCreateCustomer } from '../services/seed.js';
import { createId, privateUploadsDir, stores } from '../services/storage.js';

const router = express.Router();

router.use(requireAdminAuth);

const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt'
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, privateUploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeName = `${crypto.randomUUID()}${ext}`;
      cb(null, safeName);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Unsupported file type. Allowed: PDF, Images, Office documents, CSV, TXT.'));
    }
    if (isForbiddenDocumentName(file.originalname)) {
      return cb(
        new Error('Security policy forbids uploading DSC private keys, PINs, OTPs, or password files.')
      );
    }
    return cb(null, true);
  }
});

const PENDING_STATUSES = new Set([
  'New Request',
  'Under Review',
  'Contacted',
  'Awaiting Customer Response',
  'Awaiting Documents',
  'Quotation Shared',
  'Approved',
  'In Progress',
  'Pending Verification'
]);

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

router.get('/dashboard', requirePermission('dashboard:read'), async (req, res) => {
  try {
    const [requests, customers, tasks, auditLogs, documents] = await Promise.all([
      stores.enquiries.findAll({}),
      stores.customers.findAll({}),
      stores.tasks.findAll({}),
      stores.auditLogs.findAll({}),
      stores.documents.findAll({})
    ]);

    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const statusCounts = {};
    for (const s of REQUEST_STATUSES) statusCounts[s] = 0;

    const serviceMap = {};
    const monthlyMap = {};
    const yearlyMap = {};

    let newAndUnread = 0;
    let pendingCount = 0;
    let underReviewCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    let rejectedCancelledCount = 0;
    let todaysEnquiries = 0;
    let totalTurnaroundDays = 0;
    let turnaroundSamples = 0;

    for (const r of requests) {
      const st = r.status || 'New Request';
      statusCounts[st] = (statusCounts[st] || 0) + 1;

      if (st === 'New Request' || r.isUnread) newAndUnread++;
      if (PENDING_STATUSES.has(st)) pendingCount++;
      if (st === 'Under Review') underReviewCount++;
      if (st === 'In Progress') inProgressCount++;
      if (st === 'Completed') {
        completedCount++;
        if (r.completedAt && r.createdAt) {
          const days = Math.max(
            0,
            (new Date(r.completedAt).getTime() - new Date(r.createdAt).getTime()) / (1000 * 60 * 60 * 24)
          );
          totalTurnaroundDays += days;
          turnaroundSamples++;
        }
      }
      if (st === 'Rejected' || st === 'Cancelled') rejectedCancelledCount++;

      const createdDate = new Date(r.createdAt || Date.now());
      if (isSameDay(createdDate, now)) todaysEnquiries++;

      const srv = r.serviceRequired || 'General Advisory';
      serviceMap[srv] = (serviceMap[srv] || 0) + 1;

      const ym = `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[ym] = (monthlyMap[ym] || 0) + 1;

      const yr = String(createdDate.getFullYear());
      yearlyMap[yr] = (yearlyMap[yr] || 0) + 1;
    }

    const serviceDistribution = Object.entries(serviceMap)
      .map(([service, count]) => ({ service, count }))
      .sort((a, b) => b.count - a.count);

    const monthlyTrends = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([month, count]) => ({ month, count }));

    const yearlyTrends = Object.entries(yearlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, count]) => ({ year, count }));

    const upcomingDeadlines = [];
    for (const r of requests) {
      if (r.status === 'Completed' || r.status === 'Archived' || r.status === 'Cancelled') continue;
      if (r.deadline && new Date(r.deadline) <= next7Days) {
        upcomingDeadlines.push({
          kind: 'Request Deadline',
          id: r.referenceId,
          title: `${r.serviceRequired} — ${r.fullName}`,
          dueAt: r.deadline,
          overdue: new Date(r.deadline) < now,
          priority: r.priority || 'Medium'
        });
      }
      if (r.nextFollowUpAt && new Date(r.nextFollowUpAt) <= next7Days) {
        upcomingDeadlines.push({
          kind: 'Follow-up',
          id: r.referenceId,
          title: `Follow up: ${r.fullName}`,
          dueAt: r.nextFollowUpAt,
          overdue: new Date(r.nextFollowUpAt) < now,
          priority: r.priority || 'Medium'
        });
      }
    }
    for (const t of tasks) {
      if (t.status === 'Completed' || t.status === 'Cancelled') continue;
      if (t.dueDate && new Date(t.dueDate) <= next7Days) {
        upcomingDeadlines.push({
          kind: `Task (${t.type})`,
          id: t.taskId,
          title: t.title,
          dueAt: t.dueDate,
          overdue: new Date(t.dueDate) < now,
          priority: t.priority || 'Medium'
        });
      }
    }
    upcomingDeadlines.sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));

    const total = requests.length;
    const completionRate = total > 0 ? Number(((completedCount / total) * 100).toFixed(1)) : 0;
    const avgTurnaroundDays = turnaroundSamples > 0 ? Number((totalTurnaroundDays / turnaroundSamples).toFixed(1)) : 0;

    return res.json({
      success: true,
      metrics: {
        totalRequests: total,
        newAndUnread,
        pendingRequests: pendingCount,
        underReview: underReviewCount,
        inProgress: inProgressCount,
        completed: completedCount,
        rejectedAndCancelled: rejectedCancelledCount,
        totalCustomers: customers.length,
        todaysEnquiries,
        pendingDocs: documents.filter((d) => d.verificationStatus === 'Pending Review').length,
        overdueCount: upcomingDeadlines.filter((d) => d.overdue).length
      },
      completionStats: {
        completionRate,
        avgTurnaroundDays,
        completedCount,
        totalCount: total,
        statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count }))
      },
      serviceDistribution,
      monthlyTrends,
      yearlyTrends,
      upcomingDeadlines: upcomingDeadlines.slice(0, 12),
      recentActivities: auditLogs.slice(0, 12),
      recentRequests: requests.slice(0, 6)
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load dashboard metrics.' });
  }
});

router.get('/requests', requirePermission('requests:read'), async (req, res) => {
  try {
    const {
      search = '',
      status = 'all',
      service = 'all',
      priority = 'all',
      assignedTo = 'all',
      unreadOnly = 'false',
      includeArchived = 'false',
      sortBy = 'createdAt',
      sortDir = 'desc'
    } = req.query;

    let list = await stores.enquiries.findAll({});

    if (includeArchived !== 'true' && status !== 'Archived') {
      list = list.filter((r) => r.status !== 'Archived');
    }
    if (status !== 'all') {
      list = list.filter((r) => r.status === status);
    }
    if (service !== 'all') {
      list = list.filter((r) => (r.serviceRequired || '').toLowerCase() === service.toLowerCase());
    }
    if (priority !== 'all') {
      list = list.filter((r) => (r.priority || 'Medium') === priority);
    }
    if (assignedTo !== 'all') {
      if (assignedTo === 'unassigned') {
        list = list.filter((r) => !r.assignedToId);
      } else if (assignedTo === 'mine') {
        list = list.filter((r) => r.assignedToId === req.admin.adminId);
      } else {
        list = list.filter((r) => r.assignedToId === assignedTo);
      }
    }
    if (unreadOnly === 'true') {
      list = list.filter((r) => Boolean(r.isUnread));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.referenceId || '').toLowerCase().includes(q) ||
          (r.fullName || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.phone || '').toLowerCase().includes(q) ||
          (r.serviceRequired || '').toLowerCase().includes(q) ||
          (r.businessType || '').toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let av = a[sortBy];
      let bv = b[sortBy];
      if (sortBy === 'createdAt' || sortBy === 'updatedAt' || sortBy === 'deadline') {
        av = av ? new Date(av).getTime() : 0;
        bv = bv ? new Date(bv).getTime() : 0;
      } else {
        av = String(av || '').toLowerCase();
        bv = String(bv || '').toLowerCase();
      }
      if (av === bv) return 0;
      return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });

    return res.json({
      success: true,
      count: list.length,
      requests: list,
      statuses: REQUEST_STATUSES,
      priorities: REQUEST_PRIORITIES
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/requests/:referenceId', requirePermission('requests:read'), async (req, res) => {
  try {
    const request = await stores.enquiries.findOne({ referenceId: req.params.referenceId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Service request not found.' });
    }

    const [customer, documents, tasks] = await Promise.all([
      request.customerId ? stores.customers.findOne({ customerId: request.customerId }) : null,
      stores.documents.findAll({ requestId: request.referenceId }),
      stores.tasks.findAll({ requestId: request.referenceId })
    ]);

    return res.json({
      success: true,
      request,
      customer,
      documents,
      tasks
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/requests/:referenceId', requirePermission('requests:update'), async (req, res) => {
  try {
    const { referenceId } = req.params;
    const existing = await stores.enquiries.findOne({ referenceId });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Service request not found.' });
    }

    const { status, priority, assignedToId, deadline, nextFollowUpAt, isUnread } = req.body || {};
    const updates = {};
    const timelineAdditions = [];

    if (status && status !== existing.status) {
      if (!REQUEST_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, error: 'Invalid lifecycle status.' });
      }
      if (status === 'Archived' && !req.adminPermissions.includes('requests:archive')) {
        return res.status(403).json({ success: false, error: 'Permission required to archive requests.' });
      }
      updates.status = status;
      updates.isUnread = false;
      if (status === 'Archived') updates.archivedAt = new Date().toISOString();
      if (status === 'Completed') updates.completedAt = new Date().toISOString();
      timelineAdditions.push({
        id: createId('TL'),
        action: 'Status Changed',
        details: `${existing.status} → ${status}`,
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        timestamp: new Date().toISOString()
      });

      await createNotification({
        type: 'status_change',
        title: `Request ${referenceId} → ${status}`,
        message: `${existing.serviceRequired} for ${existing.fullName} updated by ${req.admin.name}.`,
        severity: status === 'Rejected' || status === 'Cancelled' ? 'warning' : 'info',
        targetAdminId: existing.assignedToId || null,
        linkSection: 'requests',
        linkTargetId: referenceId
      });

      await recordAuditLog({
        admin: req.admin,
        action: 'request_status_changed',
        targetType: 'ServiceRequest',
        targetId: referenceId,
        targetLabel: existing.serviceRequired,
        details: `${existing.status} -> ${status}`,
        req
      });
    }

    if (priority && priority !== existing.priority) {
      if (!REQUEST_PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, error: 'Invalid priority.' });
      }
      updates.priority = priority;
      timelineAdditions.push({
        id: createId('TL'),
        action: 'Priority Updated',
        details: `${existing.priority || 'Medium'} → ${priority}`,
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        timestamp: new Date().toISOString()
      });
    }

    if (assignedToId !== undefined && assignedToId !== existing.assignedToId) {
      if (!req.adminPermissions.includes('requests:assign')) {
        return res.status(403).json({ success: false, error: 'Permission required to assign requests.' });
      }
      let assignedName = 'Unassigned';
      if (assignedToId) {
        const assignee = await stores.admins.findOne({ adminId: assignedToId });
        if (!assignee || !assignee.isActive) {
          return res.status(400).json({ success: false, error: 'Assignee admin is invalid or inactive.' });
        }
        assignedName = assignee.name;
      }
      updates.assignedToId = assignedToId || null;
      updates.assignedToName = assignedName;
      timelineAdditions.push({
        id: createId('TL'),
        action: 'Assignment Updated',
        details: `Assigned to ${assignedName}`,
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        timestamp: new Date().toISOString()
      });

      if (assignedToId) {
        await createNotification({
          type: 'request_assigned',
          title: `Assigned: ${referenceId}`,
          message: `You were assigned ${existing.serviceRequired} (${existing.fullName}) by ${req.admin.name}.`,
          severity: 'info',
          targetAdminId: assignedToId,
          linkSection: 'requests',
          linkTargetId: referenceId
        });
      }

      await recordAuditLog({
        admin: req.admin,
        action: 'request_assigned',
        targetType: 'ServiceRequest',
        targetId: referenceId,
        targetLabel: existing.fullName,
        details: `Assigned to ${assignedName}`,
        req
      });
    }

    if (deadline !== undefined) {
      updates.deadline = deadline || null;
      timelineAdditions.push({
        id: createId('TL'),
        action: 'Deadline Set',
        details: deadline ? new Date(deadline).toLocaleDateString() : 'Cleared deadline',
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        timestamp: new Date().toISOString()
      });
    }

    if (nextFollowUpAt !== undefined) {
      updates.nextFollowUpAt = nextFollowUpAt || null;
      timelineAdditions.push({
        id: createId('TL'),
        action: 'Follow-up Scheduled',
        details: nextFollowUpAt ? new Date(nextFollowUpAt).toLocaleString() : 'Cleared follow-up',
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        timestamp: new Date().toISOString()
      });
    }

    if (typeof isUnread === 'boolean') {
      updates.isUnread = isUnread;
    }

    if (timelineAdditions.length > 0) {
      updates.timeline = [...(existing.timeline || []), ...timelineAdditions];
    }

    const updated = await stores.enquiries.updateOne(referenceId, updates);
    return res.json({ success: true, request: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/requests/:referenceId/notes', requirePermission('requests:notes'), async (req, res) => {
  try {
    const { referenceId } = req.params;
    const { text } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Note text is required.' });
    }
    const existing = await stores.enquiries.findOne({ referenceId });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Service request not found.' });
    }

    const note = {
      id: createId('NOTE'),
      authorId: req.admin.adminId,
      authorName: req.admin.name,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    const updated = await stores.enquiries.updateOne(referenceId, {
      internalNotes: [note, ...(existing.internalNotes || [])],
      timeline: [
        ...(existing.timeline || []),
        {
          id: createId('TL'),
          action: 'Internal Note Added',
          details: `${req.admin.name} added an internal note`,
          actorId: req.admin.adminId,
          actorName: req.admin.name,
          timestamp: new Date().toISOString()
        }
      ]
    });

    await recordAuditLog({
      admin: req.admin,
      action: 'request_note_added',
      targetType: 'ServiceRequest',
      targetId: referenceId,
      targetLabel: existing.fullName,
      details: 'Internal administrative note recorded',
      req
    });

    return res.status(201).json({ success: true, request: updated, note });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/requests/:referenceId/communicate', requirePermission('communications:send'), async (req, res) => {
  try {
    const { referenceId } = req.params;
    const { channel = 'Email', subject = '', message } = req.body || {};
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message content is required.' });
    }

    const request = await stores.enquiries.findOne({ referenceId });
    if (!request) {
      return res.status(404).json({ success: false, error: 'Service request not found.' });
    }

    let mailResult = { sent: false, simulated: false };
    if (channel === 'Email') {
      mailResult = await sendMailSafely({
        to: request.email,
        subject: subject.trim() || `FINAXIS Advisory Update [${referenceId}]`,
        text: `Dear ${request.fullName},\n\nRegarding your service request ${referenceId} (${request.serviceRequired}):\n\n${message.trim()}\n\nWarm regards,\nFINAXIS Coordinated Service Desk`
      });
    }

    if (request.customerId) {
      const cust = await stores.customers.findOne({ customerId: request.customerId });
      if (cust) {
        const commEntry = {
          id: createId('COM'),
          channel,
          direction: 'Outbound',
          subject: subject.trim() || `Request ${referenceId}`,
          summary: message.trim(),
          requestRef: referenceId,
          actorId: req.admin.adminId,
          actorName: req.admin.name,
          createdAt: new Date().toISOString()
        };
        await stores.customers.updateOne(cust.customerId, {
          communicationLog: [commEntry, ...(cust.communicationLog || [])]
        });
      }
    }

    await stores.enquiries.updateOne(referenceId, {
      timeline: [
        ...(request.timeline || []),
        {
          id: createId('TL'),
          action: `Customer ${channel}`,
          details: subject.trim() || message.trim().slice(0, 120),
          actorId: req.admin.adminId,
          actorName: req.admin.name,
          timestamp: new Date().toISOString()
        }
      ]
    });

    await recordAuditLog({
      admin: req.admin,
      action: 'customer_communication_logged',
      targetType: 'ServiceRequest',
      targetId: referenceId,
      targetLabel: request.email,
      details: `${channel}: ${subject.trim() || 'Client update'}`,
      req
    });

    return res.json({ success: true, mailResult });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/requests/:referenceId', requirePermission('requests:delete'), async (req, res) => {
  try {
    const { referenceId } = req.params;
    const existing = await stores.enquiries.findOne({ referenceId });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Service request not found.' });
    }
    await stores.enquiries.deleteOne(referenceId);
    await recordAuditLog({
      admin: req.admin,
      action: 'request_deleted',
      targetType: 'ServiceRequest',
      targetId: referenceId,
      targetLabel: `${existing.fullName} (${existing.serviceRequired})`,
      details: 'Permanently deleted service request',
      req
    });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/customers', requirePermission('customers:read'), async (req, res) => {
  try {
    const { search = '', status = 'all' } = req.query;
    const [customers, requests, documents, tasks] = await Promise.all([
      stores.customers.findAll({}),
      stores.enquiries.findAll({}),
      stores.documents.findAll({}),
      stores.tasks.findAll({})
    ]);

    let enriched = customers.map((c) => {
      const custReqs = requests.filter((r) => r.customerId === c.customerId);
      const activeReqs = custReqs.filter((r) => PENDING_STATUSES.has(r.status)).length;
      const custDocs = documents.filter((d) => d.customerId === c.customerId).length;
      const custTasks = tasks.filter((t) => t.customerId === c.customerId && t.status !== 'Completed').length;
      return {
        ...c,
        totalRequests: custReqs.length,
        activeRequests: activeReqs,
        documentCount: custDocs,
        openTaskCount: custTasks
      };
    });

    if (status !== 'all') {
      enriched = enriched.filter((c) => c.status === status);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      enriched = enriched.filter(
        (c) =>
          (c.customerId || '').toLowerCase().includes(q) ||
          (c.fullName || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          (c.organizationName || '').toLowerCase().includes(q) ||
          (c.gstin || '').toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, customers: enriched });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/customers', requirePermission('customers:write'), async (req, res) => {
  try {
    const { fullName, email, phone, organizationName, businessType, gstin, pan, cityState, status, classification } =
      req.body || {};
    if (!fullName || !email || !phone) {
      return res.status(400).json({ success: false, error: 'Full name, email, and phone are required.' });
    }
    const created = await stores.customers.create({
      customerId: createId('CUS'),
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      organizationName: (organizationName || '').trim(),
      businessType: businessType || 'Other Business Entity',
      gstin: (gstin || '').trim().toUpperCase(),
      pan: (pan || '').trim().toUpperCase(),
      cityState: (cityState || '').trim(),
      status: status || 'Active',
      classification: classification || 'Standard',
      internalNotes: [],
      communicationLog: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    await recordAuditLog({
      admin: req.admin,
      action: 'customer_created',
      targetType: 'Customer',
      targetId: created.customerId,
      targetLabel: created.fullName,
      details: `Created CRM profile for ${created.email}`,
      req
    });

    return res.status(201).json({ success: true, customer: created });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/customers/:customerId', requirePermission('customers:read'), async (req, res) => {
  try {
    const customer = await stores.customers.findOne({ customerId: req.params.customerId });
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found.' });
    }
    const [requests, documents, tasks] = await Promise.all([
      stores.enquiries.findAll({ customerId: customer.customerId }),
      stores.documents.findAll({ customerId: customer.customerId }),
      stores.tasks.findAll({ customerId: customer.customerId })
    ]);
    return res.json({ success: true, customer, requests, documents, tasks });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/customers/:customerId', requirePermission('customers:write'), async (req, res) => {
  try {
    const { customerId } = req.params;
    const existing = await stores.customers.findOne({ customerId });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Customer not found.' });
    }

    const allowed = [
      'fullName', 'email', 'phone', 'organizationName', 'businessType',
      'gstin', 'pan', 'cityState', 'status', 'classification', 'lastFollowUpAt'
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await stores.customers.updateOne(customerId, updates);
    await recordAuditLog({
      admin: req.admin,
      action: 'customer_updated',
      targetType: 'Customer',
      targetId: customerId,
      targetLabel: updated.fullName,
      details: `Updated fields: ${Object.keys(updates).join(', ')}`,
      req
    });

    return res.json({ success: true, customer: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/customers/:customerId/notes', requirePermission('customers:write'), async (req, res) => {
  try {
    const { customerId } = req.params;
    const { text } = req.body || {};
    if (!text || !text.trim()) return res.status(400).json({ success: false, error: 'Note text is required.' });
    const existing = await stores.customers.findOne({ customerId });
    if (!existing) return res.status(404).json({ success: false, error: 'Customer not found.' });

    const note = {
      id: createId('CNOTE'),
      authorId: req.admin.adminId,
      authorName: req.admin.name,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };
    const updated = await stores.customers.updateOne(customerId, {
      internalNotes: [note, ...(existing.internalNotes || [])]
    });
    return res.status(201).json({ success: true, customer: updated, note });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/customers/:customerId/communications', requirePermission('communications:send'), async (req, res) => {
  try {
    const { customerId } = req.params;
    const { channel = 'Phone', direction = 'Outbound', subject = '', summary, sendEmail = false } = req.body || {};
    if (!summary || !summary.trim()) {
      return res.status(400).json({ success: false, error: 'Communication summary is required.' });
    }
    const existing = await stores.customers.findOne({ customerId });
    if (!existing) return res.status(404).json({ success: false, error: 'Customer not found.' });

    if (sendEmail && channel === 'Email') {
      await sendMailSafely({
        to: existing.email,
        subject: subject.trim() || 'FINAXIS Advisory Communication',
        text: `Dear ${existing.fullName},\n\n${summary.trim()}\n\nRegards,\nFINAXIS Advisory Team`
      });
    }

    const entry = {
      id: createId('COM'),
      channel,
      direction,
      subject: subject.trim(),
      summary: summary.trim(),
      actorId: req.admin.adminId,
      actorName: req.admin.name,
      createdAt: new Date().toISOString()
    };
    const updated = await stores.customers.updateOne(customerId, {
      communicationLog: [entry, ...(existing.communicationLog || [])],
      lastFollowUpAt: new Date().toISOString()
    });

    await recordAuditLog({
      admin: req.admin,
      action: 'customer_communication_logged',
      targetType: 'Customer',
      targetId: customerId,
      targetLabel: existing.fullName,
      details: `${channel} (${direction}): ${subject.trim() || summary.trim().slice(0, 80)}`,
      req
    });

    return res.status(201).json({ success: true, customer: updated, entry });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/documents', requirePermission('documents:read'), async (req, res) => {
  try {
    const { requestId, customerId, category, verificationStatus } = req.query;
    let docs = await stores.documents.findAll({});
    if (requestId) docs = docs.filter((d) => d.requestId === requestId);
    if (customerId) docs = docs.filter((d) => d.customerId === customerId);
    if (category && category !== 'all') docs = docs.filter((d) => d.category === category);
    if (verificationStatus && verificationStatus !== 'all') {
      docs = docs.filter((d) => d.verificationStatus === verificationStatus);
    }
    return res.json({ success: true, documents: docs });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post(
  '/documents',
  requirePermission('documents:upload'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, error: err.message || 'File upload failed.' });
      }
      return next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Please select a file to upload.' });
      }
      const { requestId = '', customerId = '', category = 'Other', notes = '' } = req.body || {};

      let resolvedCustomerId = customerId || null;
      let resolvedCustomerName = '';
      if (requestId) {
        const reqDoc = await stores.enquiries.findOne({ referenceId: requestId });
        if (reqDoc) {
          resolvedCustomerId = resolvedCustomerId || reqDoc.customerId;
          resolvedCustomerName = reqDoc.fullName;
        }
      }
      if (resolvedCustomerId && !resolvedCustomerName) {
        const cust = await stores.customers.findOne({ customerId: resolvedCustomerId });
        if (cust) resolvedCustomerName = cust.fullName;
      }

      const record = await stores.documents.create({
        documentId: createId('DOC'),
        requestId: requestId || null,
        requestRef: requestId || '',
        customerId: resolvedCustomerId,
        customerName: resolvedCustomerName,
        originalName: req.file.originalname,
        storedFileName: req.file.filename,
        mimeType: req.file.mimetype || 'application/octet-stream',
        sizeBytes: req.file.size,
        category,
        verificationStatus: 'Pending Review',
        uploadedById: req.admin.adminId,
        uploadedByName: req.admin.name,
        notes: String(notes || '').trim(),
        history: [
          {
            action: 'Uploaded',
            actorId: req.admin.adminId,
            actorName: req.admin.name,
            notes: `Uploaded to private vault (${category})`,
            timestamp: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      await createNotification({
        type: 'document_pending',
        title: `New Document Pending Verification`,
        message: `${req.file.originalname} (${category}) uploaded by ${req.admin.name}.`,
        severity: 'info',
        linkSection: 'documents',
        linkTargetId: record.documentId
      });

      await recordAuditLog({
        admin: req.admin,
        action: 'document_uploaded',
        targetType: 'Document',
        targetId: record.documentId,
        targetLabel: record.originalName,
        details: `Category: ${category} | Request: ${requestId || 'N/A'}`,
        req
      });

      return res.status(201).json({ success: true, document: record });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
);

router.get('/documents/:documentId/download', requirePermission('documents:read'), async (req, res) => {
  try {
    const doc = await stores.documents.findOne({ documentId: req.params.documentId });
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found.' });
    }
    const safeBasename = path.basename(doc.storedFileName);
    const fullPath = path.join(privateUploadsDir, safeBasename);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, error: 'Document binary missing from private vault.' });
    }

    await stores.documents.updateOne(doc.documentId, {
      history: [
        ...(doc.history || []),
        {
          action: 'Downloaded',
          actorId: req.admin.adminId,
          actorName: req.admin.name,
          notes: 'Authorized download',
          timestamp: new Date().toISOString()
        }
      ]
    });

    await recordAuditLog({
      admin: req.admin,
      action: 'document_downloaded',
      targetType: 'Document',
      targetId: doc.documentId,
      targetLabel: doc.originalName,
      details: `Authorized download for ${doc.requestRef || doc.customerName || 'vault record'}`,
      req
    });

    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${String(doc.originalName || 'document').replace(/"/g, '')}"`
    );
    return fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/documents/:documentId', requirePermission('documents:verify'), async (req, res) => {
  try {
    const doc = await stores.documents.findOne({ documentId: req.params.documentId });
    if (!doc) return res.status(404).json({ success: false, error: 'Document not found.' });

    const { verificationStatus, category, notes } = req.body || {};
    const updates = {};
    if (verificationStatus) {
      updates.verificationStatus = verificationStatus;
      if (verificationStatus === 'Verified') {
        updates.verifiedById = req.admin.adminId;
        updates.verifiedByName = req.admin.name;
        updates.verifiedAt = new Date().toISOString();
      }
    }
    if (category) updates.category = category;
    if (typeof notes === 'string') updates.notes = notes.trim();
    updates.history = [
      ...(doc.history || []),
      {
        action: verificationStatus ? `Marked ${verificationStatus}` : 'Updated Metadata',
        actorId: req.admin.adminId,
        actorName: req.admin.name,
        notes: notes || '',
        timestamp: new Date().toISOString()
      }
    ];

    const updated = await stores.documents.updateOne(doc.documentId, updates);
    await recordAuditLog({
      admin: req.admin,
      action: 'document_updated',
      targetType: 'Document',
      targetId: doc.documentId,
      targetLabel: doc.originalName,
      details: `Verification: ${updated.verificationStatus}`,
      req
    });

    return res.json({ success: true, document: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/documents/:documentId', requirePermission('documents:delete'), async (req, res) => {
  try {
    const doc = await stores.documents.findOne({ documentId: req.params.documentId });
    if (!doc) return res.status(404).json({ success: false, error: 'Document not found.' });

    const fullPath = path.join(privateUploadsDir, path.basename(doc.storedFileName));
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    await stores.documents.deleteOne(doc.documentId);
    await recordAuditLog({
      admin: req.admin,
      action: 'document_deleted',
      targetType: 'Document',
      targetId: doc.documentId,
      targetLabel: doc.originalName,
      details: 'Deleted document from private vault',
      req
    });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/services', requirePermission('services:read'), async (req, res) => {
  try {
    const [catalog, requests] = await Promise.all([
      stores.catalogs.findOne({ catalogKey: 'primary' }),
      stores.enquiries.findAll({})
    ]);
    const statsByService = {};
    for (const r of requests) {
      const key = (r.serviceRequired || '').toLowerCase();
      statsByService[key] = (statsByService[key] || 0) + 1;
    }

    return res.json({
      success: true,
      categories: catalog?.categories || [],
      packages: catalog?.packages || [],
      statsByService
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/services/categories', requirePermission('services:write'), async (req, res) => {
  try {
    const { title, tagline, number, isActive = true } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Category title is required.' });
    }
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const categories = [...(catalog?.categories || [])];
    const newCat = {
      categoryId: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      number: number || String(categories.length + 1).padStart(2, '0'),
      title: title.trim().toUpperCase(),
      tagline: (tagline || '').trim(),
      isActive: Boolean(isActive),
      sortOrder: categories.length + 1,
      services: []
    };
    categories.push(newCat);
    const updated = await stores.catalogs.updateOne('primary', {
      categories,
      updatedBy: req.admin.adminId
    });
    await recordAuditLog({
      admin: req.admin,
      action: 'service_category_created',
      targetType: 'ServiceCategory',
      targetId: newCat.categoryId,
      targetLabel: newCat.title,
      details: 'Created new service category',
      req
    });
    return res.status(201).json({ success: true, categories: updated.categories, category: newCat });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/services/categories/:categoryId', requirePermission('services:write'), async (req, res) => {
  try {
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const categories = (catalog?.categories || []).map((c) => {
      if (c.categoryId !== req.params.categoryId) return c;
      return {
        ...c,
        title: req.body.title !== undefined ? String(req.body.title).trim().toUpperCase() : c.title,
        tagline: req.body.tagline !== undefined ? String(req.body.tagline).trim() : c.tagline,
        number: req.body.number !== undefined ? String(req.body.number) : c.number,
        isActive: typeof req.body.isActive === 'boolean' ? req.body.isActive : c.isActive
      };
    });
    const updated = await stores.catalogs.updateOne('primary', { categories, updatedBy: req.admin.adminId });
    await recordAuditLog({
      admin: req.admin,
      action: 'service_category_updated',
      targetType: 'ServiceCategory',
      targetId: req.params.categoryId,
      targetLabel: req.params.categoryId,
      details: 'Updated service category settings',
      req
    });
    return res.json({ success: true, categories: updated.categories });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/services/items', requirePermission('services:write'), async (req, res) => {
  try {
    const { categoryId, name, description, startingPrice, isActive = true, formFields = [] } = req.body || {};
    if (!categoryId || !name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Category and service name are required.' });
    }
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const newItem = {
      serviceId: createId('SRV'),
      name: name.trim(),
      description: (description || '').trim(),
      startingPrice: (startingPrice || 'Custom Quote').trim(),
      isActive: Boolean(isActive),
      formFields: Array.isArray(formFields) ? formFields : [],
      sortOrder: 99
    };
    const categories = (catalog?.categories || []).map((c) => {
      if (c.categoryId !== categoryId) return c;
      return { ...c, services: [...(c.services || []), newItem] };
    });
    const updated = await stores.catalogs.updateOne('primary', { categories, updatedBy: req.admin.adminId });
    await recordAuditLog({
      admin: req.admin,
      action: 'service_created',
      targetType: 'ServiceItem',
      targetId: newItem.serviceId,
      targetLabel: newItem.name,
      details: `Added service under category ${categoryId}`,
      req
    });
    return res.status(201).json({ success: true, categories: updated.categories, service: newItem });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/services/items/:serviceId', requirePermission('services:write'), async (req, res) => {
  try {
    const { serviceId } = req.params;
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    let targetName = serviceId;
    const categories = (catalog?.categories || []).map((c) => ({
      ...c,
      services: (c.services || []).map((s) => {
        if (s.serviceId !== serviceId) return s;
        targetName = req.body.name || s.name;
        return {
          ...s,
          name: req.body.name !== undefined ? String(req.body.name).trim() : s.name,
          description: req.body.description !== undefined ? String(req.body.description).trim() : s.description,
          startingPrice: req.body.startingPrice !== undefined ? String(req.body.startingPrice).trim() : s.startingPrice,
          isActive: typeof req.body.isActive === 'boolean' ? req.body.isActive : s.isActive,
          formFields: Array.isArray(req.body.formFields) ? req.body.formFields : s.formFields
        };
      })
    }));
    const updated = await stores.catalogs.updateOne('primary', { categories, updatedBy: req.admin.adminId });
    await recordAuditLog({
      admin: req.admin,
      action: 'service_updated',
      targetType: 'ServiceItem',
      targetId: serviceId,
      targetLabel: targetName,
      details: 'Updated service description, pricing, status, or form fields',
      req
    });
    return res.json({ success: true, categories: updated.categories });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/packages/:packageId', requirePermission('services:write'), async (req, res) => {
  try {
    const { packageId } = req.params;
    const catalog = await stores.catalogs.findOne({ catalogKey: 'primary' });
    const packages = (catalog?.packages || []).map((p) => {
      if (p.packageId !== packageId) return p;
      return {
        ...p,
        name: req.body.name !== undefined ? String(req.body.name).trim() : p.name,
        price: req.body.price !== undefined ? String(req.body.price).trim() : p.price,
        period: req.body.period !== undefined ? String(req.body.period).trim() : p.period,
        tagline: req.body.tagline !== undefined ? String(req.body.tagline).trim() : p.tagline,
        features: Array.isArray(req.body.features) ? req.body.features : p.features,
        recommended: typeof req.body.recommended === 'boolean' ? req.body.recommended : p.recommended,
        isActive: typeof req.body.isActive === 'boolean' ? req.body.isActive : p.isActive
      };
    });
    const updated = await stores.catalogs.updateOne('primary', { packages, updatedBy: req.admin.adminId });
    await recordAuditLog({
      admin: req.admin,
      action: 'package_updated',
      targetType: 'PackageItem',
      targetId: packageId,
      targetLabel: packageId,
      details: 'Updated pricing package configuration',
      req
    });
    return res.json({ success: true, packages: updated.packages });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/tasks', requirePermission('tasks:read'), async (req, res) => {
  try {
    const { status = 'all', assignedTo = 'all' } = req.query;
    let list = await stores.tasks.findAll({}, { dueDate: 1 });
    if (status !== 'all') list = list.filter((t) => t.status === status);
    if (assignedTo === 'mine') list = list.filter((t) => t.assignedToId === req.admin.adminId);
    else if (assignedTo !== 'all') list = list.filter((t) => t.assignedToId === assignedTo);
    return res.json({ success: true, tasks: list });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tasks', requirePermission('tasks:write'), async (req, res) => {
  try {
    const {
      title, description = '', type = 'Follow-up', priority = 'Medium',
      dueDate, reminderAt = null, assignedToId = null, requestId = null, customerId = null
    } = req.body || {};
    if (!title || !dueDate) {
      return res.status(400).json({ success: false, error: 'Task title and due date are required.' });
    }

    let assignedToName = 'Unassigned';
    if (assignedToId) {
      const a = await stores.admins.findOne({ adminId: assignedToId });
      if (a) assignedToName = a.name;
    }

    let requestRef = '';
    let resolvedCustomerId = customerId;
    let customerName = '';
    if (requestId) {
      const r = await stores.enquiries.findOne({ referenceId: requestId });
      if (r) {
        requestRef = r.referenceId;
        resolvedCustomerId = resolvedCustomerId || r.customerId;
        customerName = r.fullName;
      }
    }
    if (resolvedCustomerId && !customerName) {
      const c = await stores.customers.findOne({ customerId: resolvedCustomerId });
      if (c) customerName = c.fullName;
    }

    const task = await stores.tasks.create({
      taskId: createId('TSK'),
      title: title.trim(),
      description: description.trim(),
      type,
      priority,
      status: 'Pending',
      dueDate: new Date(dueDate).toISOString(),
      reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
      assignedToId,
      assignedToName,
      requestId,
      requestRef,
      customerId: resolvedCustomerId,
      customerName,
      createdById: req.admin.adminId,
      createdByName: req.admin.name,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    if (assignedToId && assignedToId !== req.admin.adminId) {
      await createNotification({
        type: 'deadline_alert',
        title: `New Task Assigned: ${task.title}`,
        message: `Due ${new Date(task.dueDate).toLocaleDateString()} (${priority} priority).`,
        severity: priority === 'Urgent' || priority === 'High' ? 'warning' : 'info',
        targetAdminId: assignedToId,
        linkSection: 'tasks',
        linkTargetId: task.taskId
      });
    }

    await recordAuditLog({
      admin: req.admin,
      action: 'task_created',
      targetType: 'AdminTask',
      targetId: task.taskId,
      targetLabel: task.title,
      details: `Due ${task.dueDate} | Assigned: ${assignedToName}`,
      req
    });

    return res.status(201).json({ success: true, task });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/tasks/:taskId', requirePermission('tasks:write'), async (req, res) => {
  try {
    const existing = await stores.tasks.findOne({ taskId: req.params.taskId });
    if (!existing) return res.status(404).json({ success: false, error: 'Task not found.' });

    const updates = {};
    const fields = ['title', 'description', 'type', 'priority', 'status', 'dueDate', 'reminderAt'];
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (req.body.assignedToId !== undefined) {
      updates.assignedToId = req.body.assignedToId || null;
      if (req.body.assignedToId) {
        const a = await stores.admins.findOne({ adminId: req.body.assignedToId });
        updates.assignedToName = a ? a.name : 'Unassigned';
      } else {
        updates.assignedToName = 'Unassigned';
      }
    }
    if (updates.status === 'Completed' && existing.status !== 'Completed') {
      updates.completedAt = new Date().toISOString();
    }

    const updated = await stores.tasks.updateOne(req.params.taskId, updates);
    await recordAuditLog({
      admin: req.admin,
      action: 'task_updated',
      targetType: 'AdminTask',
      targetId: updated.taskId,
      targetLabel: updated.title,
      details: `Status: ${updated.status}`,
      req
    });
    return res.json({ success: true, task: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/tasks/:taskId', requirePermission('tasks:write'), async (req, res) => {
  try {
    const ok = await stores.tasks.deleteOne(req.params.taskId);
    if (!ok) return res.status(404).json({ success: false, error: 'Task not found.' });
    await recordAuditLog({
      admin: req.admin,
      action: 'task_deleted',
      targetType: 'AdminTask',
      targetId: req.params.taskId,
      targetLabel: req.params.taskId,
      details: 'Deleted task',
      req
    });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/notifications', requirePermission('notifications:read'), async (req, res) => {
  try {
    const all = await stores.notifications.findAll({});
    const mine = all.filter((n) => !n.targetAdminId || n.targetAdminId === req.admin.adminId);
    const enriched = mine.slice(0, 60).map((n) => ({
      ...n,
      isRead: Array.isArray(n.readByAdminIds) && n.readByAdminIds.includes(req.admin.adminId)
    }));
    const unreadCount = enriched.filter((n) => !n.isRead).length;
    return res.json({ success: true, notifications: enriched, unreadCount });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/notifications/:notificationId/read', requirePermission('notifications:write'), async (req, res) => {
  try {
    const n = await stores.notifications.findOne({ notificationId: req.params.notificationId });
    if (!n) return res.status(404).json({ success: false, error: 'Notification not found.' });
    const set = new Set(n.readByAdminIds || []);
    set.add(req.admin.adminId);
    await stores.notifications.updateOne(n.notificationId, { readByAdminIds: Array.from(set) });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notifications/read-all', requirePermission('notifications:write'), async (req, res) => {
  try {
    const all = await stores.notifications.findAll({});
    for (const n of all) {
      if (!n.targetAdminId || n.targetAdminId === req.admin.adminId) {
        const set = new Set(n.readByAdminIds || []);
        if (!set.has(req.admin.adminId)) {
          set.add(req.admin.adminId);
          await stores.notifications.updateOne(n.notificationId, { readByAdminIds: Array.from(set) });
        }
      }
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

async function buildReportData({ startDate, endDate, service = 'all', adminId = 'all' }) {
  const [allRequests, allCustomers, allAdmins, allTasks] = await Promise.all([
    stores.enquiries.findAll({}),
    stores.customers.findAll({}),
    stores.admins.findAll({}),
    stores.tasks.findAll({})
  ]);

  const startMs = startDate ? new Date(startDate).getTime() : 0;
  const endMs = endDate ? new Date(endDate).setHours(23, 59, 59, 999) : Infinity;

  let requests = allRequests.filter((r) => {
    const t = new Date(r.createdAt || Date.now()).getTime();
    return t >= startMs && t <= endMs;
  });

  if (service !== 'all') {
    requests = requests.filter((r) => (r.serviceRequired || '').toLowerCase() === service.toLowerCase());
  }
  if (adminId !== 'all') {
    requests = requests.filter((r) => r.assignedToId === adminId);
  }

  const customers = allCustomers.filter((c) => {
    const t = new Date(c.createdAt || Date.now()).getTime();
    return t >= startMs && t <= endMs;
  });

  const serviceBreakdown = {};
  const dailyMap = {};
  const monthlyMap = {};
  const yearlyMap = {};
  let completed = 0;
  let approvedOrCompleted = 0;
  let rejectedOrCancelled = 0;
  let pending = 0;
  const overdueRequests = [];
  const now = Date.now();

  for (const r of requests) {
    const srv = r.serviceRequired || 'General Advisory';
    if (!serviceBreakdown[srv]) {
      serviceBreakdown[srv] = { service: srv, total: 0, completed: 0, pending: 0, rejectedCancelled: 0 };
    }
    serviceBreakdown[srv].total++;

    const st = r.status || 'New Request';
    if (st === 'Completed') {
      completed++;
      approvedOrCompleted++;
      serviceBreakdown[srv].completed++;
    } else if (st === 'Approved' || st === 'In Progress' || st === 'Pending Verification') {
      approvedOrCompleted++;
      pending++;
      serviceBreakdown[srv].pending++;
    } else if (st === 'Rejected' || st === 'Cancelled') {
      rejectedOrCancelled++;
      serviceBreakdown[srv].rejectedCancelled++;
    } else if (st !== 'Archived') {
      pending++;
      serviceBreakdown[srv].pending++;
    }

    if (
      r.deadline &&
      new Date(r.deadline).getTime() < now &&
      !['Completed', 'Cancelled', 'Rejected', 'Archived'].includes(st)
    ) {
      overdueRequests.push({
        referenceId: r.referenceId,
        fullName: r.fullName,
        serviceRequired: r.serviceRequired,
        status: r.status,
        deadline: r.deadline,
        assignedToName: r.assignedToName || 'Unassigned'
      });
    }

    const d = new Date(r.createdAt || Date.now());
    const dayKey = d.toISOString().slice(0, 10);
    const monthKey = d.toISOString().slice(0, 7);
    const yearKey = String(d.getFullYear());
    dailyMap[dayKey] = (dailyMap[dayKey] || 0) + 1;
    monthlyMap[monthKey] = (monthlyMap[monthKey] || 0) + 1;
    yearlyMap[yearKey] = (yearlyMap[yearKey] || 0) + 1;
  }

  const adminPerformance = allAdmins.map((a) => {
    const assigned = requests.filter((r) => r.assignedToId === a.adminId);
    const done = assigned.filter((r) => r.status === 'Completed').length;
    const open = assigned.filter((r) => PENDING_STATUSES.has(r.status)).length;
    const tasksDone = allTasks.filter((t) => t.assignedToId === a.adminId && t.status === 'Completed').length;
    return {
      adminId: a.adminId,
      name: a.name,
      role: a.role,
      assignedCount: assigned.length,
      completedCount: done,
      pendingCount: open,
      tasksCompleted: tasksDone,
      completionRate: assigned.length > 0 ? Number(((done / assigned.length) * 100).toFixed(1)) : 0
    };
  });

  const customerAcquisition = {};
  for (const c of customers) {
    const m = new Date(c.createdAt || Date.now()).toISOString().slice(0, 7);
    customerAcquisition[m] = (customerAcquisition[m] || 0) + 1;
  }

  return {
    summary: {
      totalRequests: requests.length,
      completedRequests: completed,
      pendingRequests: pending,
      rejectedOrCancelled,
      conversionRate: requests.length > 0 ? Number(((approvedOrCompleted / requests.length) * 100).toFixed(1)) : 0,
      completionRate: requests.length > 0 ? Number(((completed / requests.length) * 100).toFixed(1)) : 0,
      newCustomers: customers.length,
      overdueCount: overdueRequests.length
    },
    serviceReport: Object.values(serviceBreakdown).sort((a, b) => b.total - a.total),
    dailyReport: Object.entries(dailyMap).sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([date, count]) => ({ date, count })),
    monthlyReport: Object.entries(monthlyMap).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
    yearlyReport: Object.entries(yearlyMap).sort(([a], [b]) => a.localeCompare(b)).map(([year, count]) => ({ year, count })),
    customerAcquisition: Object.entries(customerAcquisition).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
    overdueRequests,
    adminPerformance,
    rawRequests: requests
  };
}

router.get('/reports', requirePermission('reports:read'), async (req, res) => {
  try {
    const data = await buildReportData(req.query);
    const { rawRequests: _omit, ...reportPayload } = data;
    return res.json({ success: true, ...reportPayload });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/reports/export', requirePermission('reports:export'), async (req, res) => {
  try {
    const { format = 'csv', ...filters } = req.query;
    const data = await buildReportData(filters);

    await recordAuditLog({
      admin: req.admin,
      action: 'report_exported',
      targetType: 'Report',
      targetLabel: `Export (${format.toUpperCase()})`,
      details: `Exported ${data.rawRequests.length} request record(s)`,
      req
    });

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="finaxis-requests-report.json"');
      return res.send(JSON.stringify(data.rawRequests, null, 2));
    }

    const headers = [
      'Reference ID', 'Client Name', 'Email', 'Phone', 'Business Type',
      'Service Required', 'Selected Package', 'Status', 'Priority', 'Assigned To', 'Deadline', 'Created At'
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = data.rawRequests.map((r) =>
      [
        r.referenceId,
        r.fullName,
        r.email,
        r.phone,
        r.businessType,
        r.serviceRequired,
        r.selectedPackage,
        r.status,
        r.priority || 'Medium',
        r.assignedToName || 'Unassigned',
        r.deadline || '',
        r.createdAt
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="finaxis-requests-report.csv"');
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/audit-logs', requirePermission('audit:read'), async (req, res) => {
  try {
    const { action = 'all', actorId = 'all', search = '', limit = '200' } = req.query;
    let logs = await stores.auditLogs.findAll({});
    if (action !== 'all') logs = logs.filter((l) => l.action === action);
    if (actorId !== 'all') logs = logs.filter((l) => l.actorId === actorId);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          (l.actorName || '').toLowerCase().includes(q) ||
          (l.actorEmail || '').toLowerCase().includes(q) ||
          (l.action || '').toLowerCase().includes(q) ||
          (l.targetLabel || '').toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q)
      );
    }
    const max = Math.min(500, Math.max(10, Number(limit) || 200));
    return res.json({ success: true, logs: logs.slice(0, max), total: logs.length });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/settings', requirePermission('settings:read'), async (req, res) => {
  try {
    const settings = await stores.settings.findOne({ settingsKey: 'primary' });
    return res.json({ success: true, settings });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/settings', requirePermission('settings:write'), async (req, res) => {
  try {
    const existing = await stores.settings.findOne({ settingsKey: 'primary' });
    const allowedTop = [
      'firmName', 'firmSubtitle', 'tagline', 'serviceArea',
      'contactEmail', 'contactPhone', 'businessHours', 'registeredAddress',
      'enquiryEnabled', 'autoAcknowledgeMessage', 'sessionExpiryHours'
    ];
    const updates = { updatedBy: req.admin.adminId };
    for (const k of allowedTop) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    if (req.body.notifications && typeof req.body.notifications === 'object') {
      updates.notifications = { ...(existing?.notifications || {}), ...req.body.notifications };
    }
    if (req.body.branding && typeof req.body.branding === 'object') {
      updates.branding = { ...(existing?.branding || {}), ...req.body.branding };
    }

    const updated = await stores.settings.updateOne('primary', updates);
    await recordAuditLog({
      admin: req.admin,
      action: 'settings_updated',
      targetType: 'BusinessSettings',
      targetId: 'primary',
      targetLabel: 'Website & Business Settings',
      details: `Updated: ${Object.keys(updates).filter((k) => k !== 'updatedBy').join(', ')}`,
      req
    });

    return res.json({ success: true, settings: updated });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export { linkOrCreateCustomer };
export default router;
