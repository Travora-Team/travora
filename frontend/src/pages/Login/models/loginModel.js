export const LOGIN_CHANNELS = [
  { id: 'EMAIL', label: 'البريد الإلكتروني' },
  { id: 'SMS', label: 'رسالة نصية SMS' },
  { id: 'WHATSAPP', label: 'واتساب WhatsApp' },
];

export const DEMO_ROLE_ACCOUNTS = [];

export function getPostLoginRoute(loggedUser) {
  if (!loggedUser) return '/';
  if (loggedUser.role === 'admin') {
    return '/admin';
  }
  if (loggedUser.role === 'provider') {
    const isApproved =
      loggedUser.applicationStatus === 'approved' || loggedUser.providerStatus === 'active';
    if (!isApproved) {
      return '/partner-status';
    }
    const pType = loggedUser.providerType || 'hotel';
    return `/provider/${pType}`;
  }
  return '/';
}
