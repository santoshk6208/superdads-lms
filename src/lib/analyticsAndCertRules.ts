import type { Certificate, Contact, Course, Enrollment, Order, SiteSettings } from '../types/sda';

export interface ThemeVersionRecord {
  id: string;
  versionNumber: number;
  label: string;
  snapshot: SiteSettings;
  isPublished: boolean;
  createdAt: string;
}

export interface ReconciledAnalyticsSummary {
  grossRevenueInr: number;
  refundedRevenueInr: number;
  netRevenueInr: number;
  paidOrderCount: number;
  refundedOrderCount: number;
  totalContacts: number;
  customerCount: number;
  leadToCustomerPct: number;
}

export interface CourseCompletionRow {
  courseId: string;
  courseTitle: string;
  enrolledLearners: number;
  completedLearners: number;
  completionRatePct: number;
}

/**
 * PR-05..PR-08: Reconciled revenue & conversion analytics over an optional inclusive date range.
 * Net revenue = sum(paid) - sum(refunded); Gross = sum(paid) + sum(refunded).
 */
export function computeReconciledAnalytics(params: {
  orders: Order[];
  contacts: Contact[];
  startDate?: string;
  endDate?: string;
}): ReconciledAnalyticsSummary {
  const { orders, contacts, startDate, endDate } = params;
  const startMs = startDate ? new Date(`${startDate}T00:00:00.000Z`).getTime() : null;
  const endMs = endDate ? new Date(`${endDate}T23:59:59.999Z`).getTime() : null;

  const inRange = (iso?: string) => {
    if (!iso) return true;
    const ms = new Date(iso).getTime();
    if (Number.isNaN(ms)) return true;
    if (startMs !== null && ms < startMs) return false;
    if (endMs !== null && ms > endMs) return false;
    return true;
  };

  const scopedOrders = orders.filter((o) => inRange(o.createdAt));
  const paidOrders = scopedOrders.filter((o) => o.status === 'paid');
  const refundedOrders = scopedOrders.filter((o) => o.status === 'refunded');

  const netRevenueInr = paidOrders.reduce((acc, o) => acc + o.finalAmountInr, 0);
  const refundedRevenueInr = refundedOrders.reduce((acc, o) => acc + o.finalAmountInr, 0);
  const grossRevenueInr = netRevenueInr + refundedRevenueInr;

  const scopedContacts = contacts.filter((c) => inRange(c.createdAt));
  const customerCount = scopedContacts.filter((c) => c.status === 'customer').length;
  const leadToCustomerPct =
    scopedContacts.length > 0 ? Math.round((customerCount / scopedContacts.length) * 100) : 0;

  return {
    grossRevenueInr,
    refundedRevenueInr,
    netRevenueInr,
    paidOrderCount: paidOrders.length,
    refundedOrderCount: refundedOrders.length,
    totalContacts: scopedContacts.length,
    customerCount,
    leadToCustomerPct,
  };
}

/**
 * LM-08: Per-course enrollment & completion breakdown.
 */
export function computeCourseCompletionReport(params: {
  courses: Course[];
  enrollments: Enrollment[];
  certificates: Certificate[];
}): CourseCompletionRow[] {
  const { courses, enrollments, certificates } = params;
  return courses.map((c) => {
    const enrolled = enrollments.filter((e) => e.courseId === c.id).length;
    const completed = certificates.filter(
      (cert) => cert.courseId === c.id && cert.status !== 'revoked'
    ).length;
    const completionRatePct = enrolled > 0 ? Math.min(100, Math.round((completed / enrolled) * 100)) : 0;
    return {
      courseId: c.id,
      courseTitle: c.title,
      enrolledLearners: enrolled,
      completedLearners: completed,
      completionRatePct,
    };
  });
}

/**
 * PR-06: RFC-4180 CSV serializer for reconciled exports.
 */
export function toCsvString(headers: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

/**
 * CE-14 & LM-06: Idempotent certificate issuance preserving immutable recipient/course snapshots.
 */
export function issueCertificateSnapshot(
  existing: Certificate[],
  params: {
    userId: string;
    courseId: string;
    recipientName: string;
    courseTitle: string;
    nowIso?: string;
  }
): { issued: Certificate; created: boolean } {
  const found = existing.find(
    (c) => c.courseId === params.courseId && (!c.userId || c.userId === params.userId)
  );
  if (found) {
    return { issued: found, created: false };
  }
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const cert: Certificate = {
    id: `cert-${params.courseId}-${params.userId}`,
    userId: params.userId,
    courseId: params.courseId,
    courseTitle: params.courseTitle,
    recipientName: params.recipientName,
    certificateCode: `SDA-${new Date(params.nowIso ?? Date.now()).getFullYear()}-${suffix}`,
    status: 'active',
    issuedAt: params.nowIso ?? new Date().toISOString(),
  };
  return { issued: cert, created: true };
}

/**
 * PR-03: Rolls back active theme to a prior version snapshot.
 */
export function rollbackThemeSnapshot(
  versions: ThemeVersionRecord[],
  targetVersionId: string
): { targetSnapshot: SiteSettings; nextVersions: ThemeVersionRecord[] } | null {
  const target = versions.find((v) => v.id === targetVersionId);
  if (!target) return null;
  return {
    targetSnapshot: target.snapshot,
    nextVersions: versions.map((v) => ({ ...v, isPublished: v.id === targetVersionId })),
  };
}
