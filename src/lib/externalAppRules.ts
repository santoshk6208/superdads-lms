export interface ExternalAppRecord {
  id: string;
  slug: string;
  name: string;
  category:
    | 'activation_hub'
    | 'emotional_leadership'
    | 'superdads_era'
    | 'blog'
    | 'youtube'
    | 'instagram'
    | 'custom';
  launchUrl: string;
  ssoMode: 'link_only' | 'signed_handoff';
  requiredOfferIds: string[];
  isActive: boolean;
}

export interface SsoExchangeRecord {
  token: string;
  userId: string;
  appSlug: string;
  expiresAt: string;
  usedAt?: string;
}

/**
 * AC-10: Checks whether a member can launch an external ecosystem app.
 */
export function canLaunchExternalApp(params: {
  userRole: string;
  userOfferIds: string[];
  app: ExternalAppRecord;
}): { allowed: boolean; reason?: string } {
  const { userRole, userOfferIds, app } = params;
  if (!app.isActive && userRole !== 'admin') {
    return { allowed: false, reason: 'This external app integration is currently inactive.' };
  }
  if (userRole === 'admin') return { allowed: true };
  if (app.requiredOfferIds.length > 0) {
    const hasGrant = app.requiredOfferIds.some((oid) => userOfferIds.includes(oid));
    if (!hasGrant) {
      return { allowed: false, reason: 'Requires an active offering entitlement to launch.' };
    }
  }
  return { allowed: true };
}

/**
 * AC-10: Enforces single-use + TTL for short-lived SSO handoff tokens.
 */
export function consumeSsoExchangeToken(
  record: SsoExchangeRecord,
  now = new Date()
): { valid: boolean; reason?: string; nextRecord?: SsoExchangeRecord } {
  if (record.usedAt) {
    return { valid: false, reason: 'SSO handoff token has already been used.' };
  }
  if (new Date(record.expiresAt) <= now) {
    return { valid: false, reason: 'SSO handoff token has expired.' };
  }
  return {
    valid: true,
    nextRecord: { ...record, usedAt: now.toISOString() },
  };
}
