import type { Contact } from '../types/sda';
import type { SuppressionRecord } from './crmImportRules.ts';

export interface MessageTemplateRecord {
  id: string;
  name: string;
  channel: 'email_resend' | 'whatsapp_wati';
  triggerEvent: 'manual' | 'order_paid' | 'order_refunded' | 'event_reminder' | 'lead_captured';
  subjectOrTemplate: string;
  body: string;
  isActive: boolean;
}

export interface BroadcastRecord {
  id: string;
  title: string;
  channel: 'email_resend' | 'whatsapp_wati';
  templateId?: string;
  subjectOrTemplate: string;
  body: string;
  includeOfferIds: string[];
  excludeOfferIds: string[];
  status: 'draft' | 'queued' | 'sent' | 'failed';
  totalTargeted: number;
  sentCount: number;
  suppressedCount: number;
  failedCount: number;
  sentAt?: string;
  createdAt: string;
}

export interface OutboxEventRecord {
  id: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'processed' | 'failed';
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  nextRetryAt?: string;
  createdAt: string;
  processedAt?: string;
}

export interface ResolvedRecipient {
  contactId: string;
  fullName: string;
  identifier: string;
}

/**
 * CE-01, CE-02, CE-03: Resolves broadcast audience with deduplication across multiple offerings,
 * shared inclusion/exclusion (exclusion wins), and channel suppression filtering.
 */
export function resolveBroadcastAudience(params: {
  contacts: Contact[];
  channel: 'email_resend' | 'whatsapp_wati';
  includeOfferIds: string[];
  excludeOfferIds: string[];
  suppressions: SuppressionRecord[];
  activeGrantOfferIdsByContact?: Record<string, string[]>;
}): {
  eligible: ResolvedRecipient[];
  suppressed: ResolvedRecipient[];
  excludedCount: number;
} {
  const {
    contacts,
    channel,
    includeOfferIds,
    excludeOfferIds,
    suppressions,
    activeGrantOfferIdsByContact = {},
  } = params;

  const supChannel = channel === 'email_resend' ? 'email' : 'whatsapp';
  const suppressedSet = new Set(
    suppressions
      .filter((s) => s.channel === supChannel)
      .map((s) =>
        supChannel === 'email'
          ? s.identifier.toLowerCase().trim()
          : s.identifier.replace(/[^0-9]/g, '')
      )
  );

  const seenIdentifiers = new Set<string>();
  const eligible: ResolvedRecipient[] = [];
  const suppressed: ResolvedRecipient[] = [];
  let excludedCount = 0;

  for (const contact of contacts) {
    const rawId = channel === 'email_resend' ? contact.email : contact.phone;
    const normalized =
      channel === 'email_resend'
        ? (rawId ?? '').toLowerCase().trim()
        : (rawId ?? '').replace(/[^0-9]/g, '');

    if (!normalized) continue;

    const contactOffers = new Set<string>(activeGrantOfferIdsByContact[contact.id] ?? []);

    // Exclusion wins over inclusion (CE-02)
    if (excludeOfferIds.length > 0 && excludeOfferIds.some((oid) => contactOffers.has(oid))) {
      excludedCount += 1;
      continue;
    }

    if (includeOfferIds.length > 0 && !includeOfferIds.some((oid) => contactOffers.has(oid))) {
      excludedCount += 1;
      continue;
    }

    // Deduplicate across multiple offerings (CE-01)
    if (seenIdentifiers.has(normalized)) continue;
    seenIdentifiers.add(normalized);

    const rec: ResolvedRecipient = {
      contactId: contact.id,
      fullName: contact.fullName,
      identifier: channel === 'email_resend' ? normalized : (rawId ?? normalized).trim(),
    };

    if (suppressedSet.has(normalized)) {
      suppressed.push(rec);
    } else {
      eligible.push(rec);
    }
  }

  return { eligible, suppressed, excludedCount };
}

/**
 * CE-05: Renders an immutable template snapshot with variable substitution.
 */
export function renderTemplateSnapshot(
  template: { subjectOrTemplate: string; body: string },
  vars: Record<string, string | number | undefined>
): { subjectOrTemplate: string; body: string } {
  const replaceVars = (input: string) =>
    input.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) =>
      vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
    );
  return {
    subjectOrTemplate: replaceVars(template.subjectOrTemplate),
    body: replaceVars(template.body),
  };
}

/**
 * Plans exponential backoff retry or terminal failure for an outbox event.
 */
export function planOutboxRetry(
  event: Pick<OutboxEventRecord, 'attempts' | 'maxAttempts'>,
  errorMessage: string,
  now = new Date()
): { status: 'pending' | 'failed'; attempts: number; nextRetryAt?: string; lastError: string } {
  const nextAttempts = event.attempts + 1;
  if (nextAttempts >= event.maxAttempts) {
    return {
      status: 'failed',
      attempts: nextAttempts,
      lastError: errorMessage,
    };
  }
  const delayMinutes = Math.pow(2, nextAttempts); // 2m, 4m, 8m, 16m...
  return {
    status: 'pending',
    attempts: nextAttempts,
    nextRetryAt: new Date(now.getTime() + delayMinutes * 60_000).toISOString(),
    lastError: errorMessage,
  };
}
