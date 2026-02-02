/**
 * MySpace Module - Dropdown & Display Configuration
 *
 * Centralizes all hardcoded dropdown values, color mappings,
 * and master-data category codes used by MySpace pages.
 */

// ---------------------------------------------------------------------------
// Master Data Category Codes (fetched from backend /api/master-data/:code)
// ---------------------------------------------------------------------------

/** MyProfile: education level & blood group */
export const PROFILE_MASTER_CATEGORIES = ['EDUCATION_LEVEL', 'BLOOD_GROUP'];

/** MySkills: skill category & proficiency (both from Configuration) */
export const SKILLS_MASTER_CATEGORIES = ['SKILL_CATEGORY', 'SKILL_PROFICIENCY'];

/** MyDocuments: document type for upload classification */
export const DOCUMENTS_MASTER_CATEGORIES = ['DOCUMENT_TYPE'];

// ---------------------------------------------------------------------------
// Proficiency Colors  (MySkills – badge display; values come from SKILL_PROFICIENCY master data)
// ---------------------------------------------------------------------------

export const PROFICIENCY_COLORS = {
  Beginner: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  Intermediate: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  Advanced: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  Expert: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
};

// ---------------------------------------------------------------------------
// Document Type Colors  (MyDocuments – badge display)
// ---------------------------------------------------------------------------

export const DOCUMENT_TYPE_COLORS = {
  Resume: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  'ID Proof': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  Certification: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  'Education Certificate': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  'Offer Letter': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
  Other: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};
