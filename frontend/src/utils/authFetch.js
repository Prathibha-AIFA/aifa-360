/**
 * Drop-in replacement for window.fetch() that attaches the Azure AD Bearer token.
 * Use this anywhere you'd normally write `fetch(url, options)`.
 *
 * Usage:
 *   import { authFetch } from '@/utils/authFetch';
 *   const res = await authFetch('/api/employees');
 */

import { getAccessToken } from '@/contexts/AuthContext';

export async function authFetch(url, options = {}) {
  const token = await getAccessToken();
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    window.location.href = '/';
    throw new Error('Session expired');
  }

  return res;
}
