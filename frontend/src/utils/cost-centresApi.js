// /**
//  * Projects API Service
//  */

// import { api } from './api';

// const COST_CENTRES_BASE = '/cost-centres';

// export const costCentresApi = {
//   // Get all cost centres
//   getCostCentres: async () => {
//     return api.get(COST_CENTRES_BASE);
//   },


//   // Get single cost centre by ID
//   getCostCentreByID: async (id) => {
//     return api.get(`${COST_CENTRES_BASE}/${id}`);
//   },

//   // Create new cost centre
//   createCostCentre: async (costCentreData) => {
//     return api.post(COST_CENTRES_BASE, costCentreData);
//   },

//   // Update existing cost centre
//   updateCostCentre: async (id, costCentreData) => {
//     return api.put(`${COST_CENTRES_BASE}/${id}`, costCentreData);
//   },

//   // Delete cost centre
//   deleteCostCentre: async (id) => {
//     return api.delete(`${COST_CENTRES_BASE}/${id}`);
//   },


// };

// import {api} from "../utils/api"; // your axios instance

// const BASE = "/cost-centres";

// export const getCostCentres = () => api.get(BASE);
// export const createCostCentre = (data) => api.post(BASE, data);
// export const updateCostCentre = (id, data) => api.put(`${BASE}/${id}`, data);
// export const deleteCostCentre = (id) => api.delete(`${BASE}/${id}`);\


import { getAccessToken } from '@/contexts/AuthContext';

const BASE = '/cost-centres'; 

const getHeaders = async () => {
  const headers = {};
  const token = await getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  headers['Content-Type'] = 'application/json';
  return headers;
};

export const getCostCentres = async () => {
  const res = await fetch(BASE, {
    headers: await getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch cost centres');
  return res.json();
};

export const createCostCentre = async (data) => {
 

  const res = await fetch('/cost-centres', {
    method: 'POST',
    headers: await getHeaders(),
    body: JSON.stringify(data),
  });

 

  const json = await res.json().catch(() => null);


  if (!res.ok) {
    throw new Error(json?.message || 'Failed to create cost centre');
  }

  return json;
};


export const updateCostCentre = async (id, data) => {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: await getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update cost centre');
  return res.json();
};

export const deleteCostCentre = async (id) => {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'DELETE',
    headers: await getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to delete cost centre');
  return res.json();
};
