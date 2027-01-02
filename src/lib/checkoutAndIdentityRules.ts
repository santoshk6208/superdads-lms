import type { CheckoutPage, Offer, UserProfile } from '../types/sda';

export const ANON_USER: UserProfile = {
  id: '',
  email: '',
  fullName: '',
  phone: '',
  role: 'member',
  streakDays: 0,
  points: 0,
  unsubscribedFromMarketing: false,
};

export interface HeaderIdentityView {
  showAdminLink: boolean;
  showAccountAvatar: boolean;
  showSignInLink: boolean;
  initials: string;
  displayName: string;
}

/**
 * F01: Never expose admin navigation or a default/admin avatar to a signed-out visitor
 * or before auth session state has resolved.
 */
export function resolveHeaderIdentity(params: {
  authReady: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
}): HeaderIdentityView {
  const { authReady, isAuthenticated, user } = params;
  if (!authReady || !isAuthenticated || !user.id) {
    return {
      showAdminLink: false,
      showAccountAvatar: false,
      showSignInLink: authReady,
      initials: '',
      displayName: '',
    };
  }
  const label = (user.fullName || user.email || 'U').trim();
  return {
    showAdminLink: user.role === 'admin',
    showAccountAvatar: true,
    showSignInLink: false,
    initials: label.slice(0, 2).toUpperCase(),
    displayName: label,
  };
}

export interface CheckoutPrefill {
  fullName: string;
  email: string;
  phone: string;
}

/**
 * F01: Signed-out visitors get empty personal fields; signed-in users get their own
 * profile prefilled without clobbering edits they have already typed.
 */
export function resolveCheckoutPrefill(params: {
  authReady: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
  currentDraft: CheckoutPrefill;
  hasUserEdited: boolean;
}): CheckoutPrefill {
  const { authReady, isAuthenticated, user, currentDraft, hasUserEdited } = params;
  if (hasUserEdited) {
    return currentDraft;
  }
  if (!authReady || !isAuthenticated || !user.id) {
    return { fullName: '', email: '', phone: '' };
  }
  return {
    fullName: user.fullName ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
  };
}

export type PublicCheckoutResolution =
  | { status: 'loading' }
  | { status: 'unavailable'; reason: string }
  | { status: 'ready'; page: CheckoutPage; offer: Offer };

/**
 * F02: Wait for catalogReady before rendering offer details, and never substitute
 * checkoutPages[0] when a requested slug is missing, unpublished, or inactive.
 */
export function resolvePublicCheckoutState(params: {
  catalogReady: boolean;
  slug?: string;
  checkoutPages: CheckoutPage[];
  offers: Offer[];
}): PublicCheckoutResolution {
  const { catalogReady, slug, checkoutPages, offers } = params;
  if (!catalogReady) {
    return { status: 'loading' };
  }
  if (!slug) {
    return {
      status: 'unavailable',
      reason: 'No checkout offer was specified in this link.',
    };
  }
  const page = checkoutPages.find((p) => p.slug === slug);
  if (!page || !page.isPublished) {
    return {
      status: 'unavailable',
      reason: 'This offer link is unavailable or has not been published.',
    };
  }
  const offer = offers.find((o) => o.id === page.offerId);
  if (!offer || !offer.isActive) {
    return {
      status: 'unavailable',
      reason: 'This offer is no longer active.',
    };
  }
  return { status: 'ready', page, offer };
}

/**
 * F02: Only show countdown when the saved offer explicitly enables showTimer
 * with a valid future deadline.
 */
export function resolveCountdownState(params: {
  showTimer?: boolean;
  timerDeadline?: string;
  nowMs?: number;
}): { visible: boolean; secondsLeft: number } {
  const { showTimer, timerDeadline, nowMs = Date.now() } = params;
  if (!showTimer || !timerDeadline) {
    return { visible: false, secondsLeft: 0 };
  }
  const targetMs = new Date(timerDeadline).getTime();
  if (Number.isNaN(targetMs)) {
    return { visible: false, secondsLeft: 0 };
  }
  const secondsLeft = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (secondsLeft <= 0) {
    return { visible: false, secondsLeft: 0 };
  }
  return { visible: true, secondsLeft };
}
