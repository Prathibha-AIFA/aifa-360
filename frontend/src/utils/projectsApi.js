/**
 * Projects API Service
 */

import { api } from './api';

const PROJECTS_BASE = '/projects';

export const projectsApi = {
  // Get all projects
  getAll: async () => {
    return api.get(PROJECTS_BASE);
  },

  // Get next auto-generated project ID
  getNextId: async () => {
    return api.get(`${PROJECTS_BASE}/next-id`);
  },

  // Get single project by ID
  getById: async (id) => {
    return api.get(`${PROJECTS_BASE}/${id}`);
  },

  // Create new project
  create: async (projectData) => {
    return api.post(PROJECTS_BASE, projectData);
  },

  // Update existing project
  update: async (id, projectData) => {
    return api.put(`${PROJECTS_BASE}/${id}`, projectData);
  },

  // Delete project
  delete: async (id) => {
    return api.delete(`${PROJECTS_BASE}/${id}`);
  },

  // Get technologies list
  getTechnologies: async () => {
    return api.get(`${PROJECTS_BASE}/technologies`);
  },

  // Get project categories
  getCategories: async () => {
    return api.get(`${PROJECTS_BASE}/categories`);
  },

  // Get regions list
  getRegions: async () => {
    return api.get(`${PROJECTS_BASE}/regions`);
  },
};
