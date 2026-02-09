/**
 * API Utility Functions
 * Automatically attaches Azure AD Bearer token to all requests.
 */

import { API_BASE } from '../constants/api';
import { getAccessToken } from '@/contexts/AuthContext';

/**
 * Builds headers with Authorization Bearer token.
 */
const getAuthHeaders = async (extraHeaders = {}) => {
  const headers = { ...extraHeaders };
  const token = await getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  get: async (endpoint) => {
    // Add cache-busting timestamp
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${API_BASE}${endpoint}${separator}_t=${Date.now()}`;
    const headers = await getAuthHeaders({ 'Cache-Control': 'no-cache' });
    const res = await fetch(url, {
      cache: 'no-store',
      headers,
    });
    if (res.status === 401) {
      window.location.href = '/';
      throw new Error('Session expired');
    }
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  post: async (endpoint, data) => {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (res.status === 401) {
      window.location.href = '/';
      throw new Error('Session expired');
    }
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  put: async (endpoint, data) => {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    if (res.status === 401) {
      window.location.href = '/';
      throw new Error('Session expired');
    }
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  delete: async (endpoint) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE',
      headers,
    });
    if (res.status === 401) {
      window.location.href = '/';
      throw new Error('Session expired');
    }
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
};
