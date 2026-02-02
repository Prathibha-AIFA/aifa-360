/**
 * PII Masking Utility for Audit Logs
 *
 * Masks personally identifiable information before storing in audit logs.
 * Each entity type defines which fields contain PII.
 */

const PII_FIELDS: Record<string, string[]> = {
  Employee: [
    'dateOfBirth',
    'contactNumber',
    'presentAddress',
    'permanentAddress',
    'personalEmail',
    'companyEmail',
  ],
  User: ['email'],
  MyProfile: [
    'dateOfBirth',
    'contactNumber',
    'presentAddress',
    'permanentAddress',
    'personalEmail',
    'companyEmail',
  ],
};

/**
 * Masks a single value, preserving the first 3 characters for context.
 * "john@example.com" → "joh***"
 * "555-1234"         → "555***"
 */
function maskValue(value: unknown): string {
  if (value === null || value === undefined) return String(value);
  const str = String(value);
  if (str.length <= 3) return '***';
  return str.substring(0, 3) + '***';
}

/**
 * Returns a shallow-cloned copy of `data` with PII fields masked for the given entity type.
 * Accepts either an object or a JSON string; always returns an object (or null/undefined as-is).
 */
export function maskPii(
  data: unknown,
  entityType: string,
): Record<string, any> | null | undefined {
  if (data === null || data === undefined) return data as any;

  let obj: Record<string, any>;
  if (typeof data === 'string') {
    try {
      obj = JSON.parse(data);
    } catch {
      return data as any;
    }
  } else {
    obj = { ...(data as Record<string, any>) };
  }

  const fields = PII_FIELDS[entityType];
  if (!fields) return obj;

  for (const field of fields) {
    if (field in obj && obj[field] !== null && obj[field] !== undefined) {
      obj[field] = maskValue(obj[field]);
    }
  }

  return obj;
}
