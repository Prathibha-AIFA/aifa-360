/**
 * My Profile API Service
 * Handles all API calls for employee self-service features
 */

import { authFetch } from '@/utils/authFetch';

const BASE_URL = '/api/my-profile';

/** Extract error message from a failed response */
const extractError = async (res, fallback) => {
  const body = await res.json().catch(() => ({}));
  return new Error(body.message || fallback);
};

export const myProfileApi = {
  // ─── Profile ───

  getProfile: async () => {
    const res = await authFetch(BASE_URL);
    if (!res.ok) throw await extractError(res, 'Failed to fetch profile');
    return res.json();
  },

  updateProfile: async (data) => {
    const res = await authFetch(BASE_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await extractError(res, 'Failed to update profile');
    }
    return res.json();
  },

  uploadPhoto: async (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await authFetch(`${BASE_URL}/photo`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw await extractError(res, 'Failed to upload photo');
    return res.json();
  },

  // ─── Skills ───

  getSkills: async () => {
    const res = await authFetch(`${BASE_URL}/skills`);
    if (!res.ok) throw await extractError(res, 'Failed to fetch skills');
    return res.json();
  },

  createSkill: async (data) => {
    const res = await authFetch(`${BASE_URL}/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await extractError(res, 'Failed to create skill');
    }
    return res.json();
  },

  updateSkill: async (id, data) => {
    const res = await authFetch(`${BASE_URL}/skills/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await extractError(res, 'Failed to update skill');
    }
    return res.json();
  },

  deleteSkill: async (id) => {
    const res = await authFetch(`${BASE_URL}/skills/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw await extractError(res, 'Failed to delete skill');
    return res.json();
  },

  // ─── Certifications ───

  getCertifications: async () => {
    const res = await authFetch(`${BASE_URL}/certifications`);
    if (!res.ok) throw await extractError(res, 'Failed to fetch certifications');
    return res.json();
  },

  createCertification: async (data) => {
    const res = await authFetch(`${BASE_URL}/certifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await extractError(res, 'Failed to create certification');
    }
    return res.json();
  },

  updateCertification: async (id, data) => {
    const res = await authFetch(`${BASE_URL}/certifications/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw await extractError(res, 'Failed to update certification');
    }
    return res.json();
  },

  deleteCertification: async (id) => {
    const res = await authFetch(`${BASE_URL}/certifications/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw await extractError(res, 'Failed to delete certification');
    return res.json();
  },

  // ─── Documents ───

  getDocuments: async () => {
    const res = await authFetch(`${BASE_URL}/documents`);
    if (!res.ok) throw await extractError(res, 'Failed to fetch documents');
    return res.json();
  },

  uploadDocument: async (documentType, file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    const res = await authFetch(`${BASE_URL}/documents`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw await extractError(res, 'Failed to upload document');
    return res.json();
  },

  deleteDocument: async (id) => {
    const res = await authFetch(`${BASE_URL}/documents/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw await extractError(res, 'Failed to delete document');
    return res.json();
  },
};
