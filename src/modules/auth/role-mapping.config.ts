import { Logger } from '@nestjs/common';

const logger = new Logger('RoleMapping');

/**
 * Maps Azure AD App Role values to local functional role codes.
 *
 * In your Azure AD App Registration manifest, define App Roles with these values.
 * Then in Enterprise Applications, assign users to these roles.
 *
 * NOTE: Mapping is case-insensitive. All keys are stored in lowercase.
 *
 * Azure AD App Role value  ->  Local functionalRoleCode
 */
export const AZURE_ROLE_TO_FUNCTIONAL: Record<string, string> = {
  'aifa360.finance.approver': 'FINANCE_HEAD',
  'aifa360.hr.approver': 'HR_HEAD',
  'aifa360.delivery.head': 'GLOBAL_DELIVERY_HEAD',
  'aifa360.business.owner': 'BUSINESS_OWNER',
  'aifa360.project.manager': 'PROJECT_MANAGER',
  'aifa360.resource.manager': 'RESOURCE_MANAGER',
  'aifa360.ceo': 'CEO_MD', /** TODO:Need to implement this */
  'aifa360.system.admin': 'SYSTEM_ADMIN',
};

/**
 * Given an array of Azure AD role claims, returns the first matching functional role code.
 * Returns null if no recognized role is found (user has no functional role).
 */
export function mapAzureRoleToFunctional(azureRoles: string[]): string | null {
  logger.debug(`Input Azure Roles: ${JSON.stringify(azureRoles)}`);

  if (!azureRoles || azureRoles.length === 0) {
    logger.debug('No roles provided, returning null');
    return null;
  }

  for (const role of azureRoles) {
    logger.debug(`Checking role: "${role}"`);
    const roleLower = role.toLowerCase();
    if (AZURE_ROLE_TO_FUNCTIONAL[roleLower]) {
      const mapped = AZURE_ROLE_TO_FUNCTIONAL[roleLower];
      logger.debug(`Matched: Azure role "${role}" -> Functional role "${mapped}"`);
      return mapped;
    } else {
      logger.debug(`No mapping found for "${role}"`);
    }
  }

  logger.warn(`No matching functional role found for Azure roles: ${JSON.stringify(azureRoles)}`);
  return null;
}
