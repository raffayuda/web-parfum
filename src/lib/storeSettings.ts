export interface SocialChannel {
  id: string;
  platform: string;
  handle: string;
  url: string;
}

export interface AdminContact {
  id: string;
  label: string;
  number: string;
  display: string;
  isPrimary?: boolean;
}

export interface QrisConfig {
  qrisImageUrl: string;
  qrisMerchantName: string;
  qrisNmid: string;
}

export const DEFAULT_SOCIALS: SocialChannel[] = [
  {
    id: 'social-instagram',
    platform: 'Instagram',
    handle: '@omoo.parfums',
    url: 'https://www.instagram.com/omoo.parfums/',
  },
  {
    id: 'social-facebook',
    platform: 'Facebook',
    handle: 'OMOO Parfums',
    url: 'https://www.facebook.com/omoo.parfums',
  },
  {
    id: 'social-threads',
    platform: 'Threads',
    handle: '@omoo.parfums',
    url: 'https://www.threads.net/@omoo.parfums',
  },
];

export const DEFAULT_ADMIN_CONTACTS: AdminContact[] = [
  {
    id: 'admin-wa-1',
    label: 'Admin Utama',
    number: '6281200000000',
    display: '+62 812 0000 0000',
    isPrimary: true,
  },
];

export const DEFAULT_QRIS_CONFIG: QrisConfig = {
  qrisImageUrl: '',
  qrisMerchantName: 'OMOO INDONESIA',
  qrisNmid: 'ID102026OMOO01',
};

export function normalizeWaDigits(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function formatWaDisplay(raw?: string | null): string {
  const digits = normalizeWaDigits(raw);
  if (!digits) return '+62 812 0000 0000';
  if (digits.startsWith('62') && digits.length >= 10) {
    const rest = digits.slice(2);
    const p1 = rest.slice(0, 3);
    const p2 = rest.slice(3, 7);
    const p3 = rest.slice(7);
    return `+62 ${[p1, p2, p3].filter(Boolean).join(' ')}`;
  }
  return `+${digits}`;
}

export function resolveSocialChannels(rawSettings?: Record<string, any> | null): SocialChannel[] {
  if (rawSettings && Array.isArray(rawSettings.socials)) {
    return rawSettings.socials
      .filter((item) => item && (item.platform || item.url || item.handle))
      .map((item, idx) => ({
        id: String(item.id || `social-${idx + 1}`),
        platform: String(item.platform || 'Sosial Media').trim(),
        handle: String(item.handle || item.platform || '').trim(),
        url: String(item.url || '').trim(),
      }));
  }

  return DEFAULT_SOCIALS.map((def) => {
    if (def.platform === 'Instagram') {
      return {
        ...def,
        handle: String(rawSettings?.instagramHandle || def.handle).trim(),
        url: String(rawSettings?.instagramUrl || def.url).trim(),
      };
    }
    if (def.platform === 'Facebook' && rawSettings?.facebookUrl) {
      return {
        ...def,
        handle: String(rawSettings?.facebookHandle || def.handle).trim(),
        url: String(rawSettings.facebookUrl).trim(),
      };
    }
    if (def.platform === 'Threads' && rawSettings?.threadsUrl) {
      return {
        ...def,
        handle: String(rawSettings?.threadsHandle || def.handle).trim(),
        url: String(rawSettings.threadsUrl).trim(),
      };
    }
    return { ...def };
  });
}

export function resolveAdminContacts(rawSettings?: Record<string, any> | null): AdminContact[] {
  if (rawSettings && Array.isArray(rawSettings.adminContacts) && rawSettings.adminContacts.length > 0) {
    const normalized = rawSettings.adminContacts
      .map((c: any, idx: number) => {
        const number = normalizeWaDigits(c?.number);
        if (!number) return null;
        return {
          id: String(c?.id || `admin-wa-${idx + 1}`),
          label: String(c?.label || `Admin ${idx + 1}`).trim(),
          number,
          display: String(c?.display || formatWaDisplay(number)).trim(),
          isPrimary: Boolean(c?.isPrimary),
        } as AdminContact;
      })
      .filter(Boolean) as AdminContact[];

    if (normalized.length > 0) {
      if (!normalized.some((c) => c.isPrimary)) {
        normalized[0].isPrimary = true;
      }
      return normalized;
    }
  }

  const fallbackDigits = normalizeWaDigits(rawSettings?.whatsappNumber) || DEFAULT_ADMIN_CONTACTS[0].number;
  return [
    {
      id: 'admin-wa-1',
      label: 'Admin Utama',
      number: fallbackDigits,
      display: String(rawSettings?.whatsappDisplay || formatWaDisplay(fallbackDigits)).trim(),
      isPrimary: true,
    },
  ];
}

export function getPrimaryAdminContact(rawSettings?: Record<string, any> | null): AdminContact {
  const list = resolveAdminContacts(rawSettings);
  return list.find((c) => c.isPrimary) || list[0] || DEFAULT_ADMIN_CONTACTS[0];
}

export function isMembershipFeatureEnabled(rawSettings?: Record<string, any> | null): boolean {
  if (!rawSettings) return true;
  return rawSettings.membershipEnabled !== false;
}

export function resolveQrisConfig(rawSettings?: Record<string, any> | null): QrisConfig {
  return {
    qrisImageUrl: String(rawSettings?.qrisImageUrl || '').trim(),
    qrisMerchantName: String(rawSettings?.qrisMerchantName || DEFAULT_QRIS_CONFIG.qrisMerchantName).trim(),
    qrisNmid: String(rawSettings?.qrisNmid || DEFAULT_QRIS_CONFIG.qrisNmid).trim(),
  };
}

export function buildWhatsappHref(
  message: string,
  rawSettingsOrNumber?: Record<string, any> | string | null
): string {
  const number =
    typeof rawSettingsOrNumber === 'string'
      ? normalizeWaDigits(rawSettingsOrNumber) || DEFAULT_ADMIN_CONTACTS[0].number
      : getPrimaryAdminContact(rawSettingsOrNumber).number;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
