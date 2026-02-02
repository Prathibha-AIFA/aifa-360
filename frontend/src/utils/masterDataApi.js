/**
 * Master Data API - fetches configurable dropdown/enum values from the backend.
 * Base endpoint: /api/master-data
 */

import { authFetch } from '@/utils/authFetch';

const MASTER_DATA_BASE = '/api/master-data';

/** Fetch active values for a single category. Returns array of value strings. */
export async function fetchMasterDataValues(categoryCode) {
  const res = await authFetch(
    `${MASTER_DATA_BASE}/${categoryCode}?_t=${Date.now()}`,
    { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } },
  );
  if (!res.ok) return [];
  const data = await res.json();
  // Each item has { id, categoryCode, code, value, displayOrder, isActive }
  return data.map((item) => item.value);
}

/** Fetch full objects (code + value) for a category. Useful for admin UIs. */
export async function fetchMasterDataFull(categoryCode) {
  const res = await authFetch(
    `${MASTER_DATA_BASE}/${categoryCode}?_t=${Date.now()}`,
    { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } },
  );
  if (!res.ok) return [];
  return res.json();
}

/** Fetch all master data categories. */
export async function fetchMasterDataCategories() {
  const res = await authFetch(
    `${MASTER_DATA_BASE}/categories?_t=${Date.now()}`,
    { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } },
  );
  if (!res.ok) return [];
  return res.json();
}

/**
 * Fetch multiple categories in parallel.
 * @param {string[]} categoryCodes - e.g. ['DEPARTMENT','DESIGNATION','REGION']
 * @returns {Object} Map of categoryCode -> string[]
 */
export async function fetchMultipleMasterData(categoryCodes) {
  const results = await Promise.all(
    categoryCodes.map((code) =>
      fetchMasterDataValues(code).catch(() => []),
    ),
  );
  const map = {};
  categoryCodes.forEach((code, i) => {
    map[code] = results[i];
  });
  return map;
}
