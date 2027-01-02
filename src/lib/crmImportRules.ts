import type { Contact } from '../types/sda';

export interface SuppressionRecord {
  id: string;
  channel: 'email' | 'whatsapp';
  identifier: string;
  reason: string;
  source: string;
  createdAt: string;
}

export interface StagedCsvRow {
  rowNumber: number;
  fullName: string;
  email: string;
  phone: string;
  action: 'insert' | 'update' | 'error';
  error?: string;
  emailSuppressed: boolean;
  whatsappSuppressed: boolean;
}

export interface StagedCsvPreview {
  rows: StagedCsvRow[];
  validCount: number;
  insertCount: number;
  updateCount: number;
  errorCount: number;
  suppressedPreservedCount: number;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function isRecipientSuppressed(
  channel: 'email' | 'whatsapp',
  identifier: string,
  suppressions: SuppressionRecord[]
): boolean {
  const norm = channel === 'email' ? normalizeEmail(identifier) : normalizePhone(identifier);
  if (!norm) return false;
  return suppressions.some((s) => {
    if (s.channel !== channel) return false;
    const sNorm = channel === 'email' ? normalizeEmail(s.identifier) : normalizePhone(s.identifier);
    return sNorm === norm;
  });
}

export function parseCsvText(csvText: string): Array<{ fullName: string; email: string; phone: string }> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const hasHeader = firstLower.includes('email') || firstLower.includes('name');
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    return {
      fullName: cols[0] ?? '',
      email: cols[1] ?? '',
      phone: cols[2] ?? '',
    };
  });
}

export function stageContactImport(params: {
  rawRows: Array<{ fullName: string; email: string; phone: string }>;
  existingContacts: Contact[];
  suppressions: SuppressionRecord[];
}): StagedCsvPreview {
  const { rawRows, existingContacts, suppressions } = params;
  const seenEmails = new Set<string>();
  const existingEmails = new Set(existingContacts.map((c) => normalizeEmail(c.email)));

  const rows: StagedCsvRow[] = [];
  let insertCount = 0;
  let updateCount = 0;
  let errorCount = 0;
  let suppressedPreservedCount = 0;

  rawRows.forEach((raw, idx) => {
    const rowNumber = idx + 1;
    const fullName = raw.fullName.trim();
    const email = normalizeEmail(raw.email);
    const phone = raw.phone.trim();

    const emailSuppressed = isRecipientSuppressed('email', email, suppressions);
    const whatsappSuppressed = isRecipientSuppressed('whatsapp', phone, suppressions);

    if (!fullName || !email || !email.includes('@')) {
      errorCount += 1;
      rows.push({
        rowNumber,
        fullName,
        email,
        phone,
        action: 'error',
        error: 'Valid full name and email are required.',
        emailSuppressed,
        whatsappSuppressed,
      });
      return;
    }

    if (seenEmails.has(email)) {
      errorCount += 1;
      rows.push({
        rowNumber,
        fullName,
        email,
        phone,
        action: 'error',
        error: 'Duplicate email in CSV batch.',
        emailSuppressed,
        whatsappSuppressed,
      });
      return;
    }

    seenEmails.add(email);
    if (emailSuppressed || whatsappSuppressed) {
      suppressedPreservedCount += 1;
    }

    if (existingEmails.has(email)) {
      updateCount += 1;
      rows.push({
        rowNumber,
        fullName,
        email,
        phone,
        action: 'update',
        emailSuppressed,
        whatsappSuppressed,
      });
    } else {
      insertCount += 1;
      rows.push({
        rowNumber,
        fullName,
        email,
        phone,
        action: 'insert',
        emailSuppressed,
        whatsappSuppressed,
      });
    }
  });

  return {
    rows,
    validCount: insertCount + updateCount,
    insertCount,
    updateCount,
    errorCount,
    suppressedPreservedCount,
  };
}
