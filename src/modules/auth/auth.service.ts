import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User, OperationalRole, Permission, FunctionalRole, Employee } from '../../common/entities';
import { mapAzureRoleToFunctional } from './role-mapping.config';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  azureAdOid: string;
  employeeId: number | null;
  functionalRoleCode: string | null;
  operationalRoleIds: number[];
  permissions: string[];
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(OperationalRole)
    private readonly operationalRoleRepository: Repository<OperationalRole>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(FunctionalRole)
    private readonly functionalRoleRepository: Repository<FunctionalRole>,
  ) {}

  /**
   * Given the decoded Azure AD token claims, find or create the user
   * and return the full user object with resolved permissions.
   */
  async getOrProvisionUser(claims: {
    oid: string;
    email: string;
    name: string;
    roles: string[];
  }): Promise<AuthenticatedUser> {
    const { oid, email, name, roles } = claims;

    this.logger.log('=== getOrProvisionUser called ===');
    this.logger.log(`Processing user: ${name} (${email})`);
    this.logger.log(`Azure AD Roles received: ${JSON.stringify(roles)}`);

    // Map Azure AD App Roles to local functional role
    const functionalRoleCode = mapAzureRoleToFunctional(roles);

    this.logger.log(`Mapped Functional Role Code: ${functionalRoleCode || 'NONE'}`);
    this.logger.log('=================================');

    // Find existing user by Azure AD Object ID, fallback to email
    let user = await this.userRepository.findOne({
      where: [{ azureAdOid: oid }, { email }],
    });

    if (user) {
      // Update fields if changed
      let needsUpdate = false;

      if (user.azureAdOid !== oid) {
        user.azureAdOid = oid;
        needsUpdate = true;
      }
      if (user.name !== name) {
        user.name = name;
        needsUpdate = true;
      }
      if (user.email !== email) {
        user.email = email;
        needsUpdate = true;
      }
      if (user.functionalRoleCode !== functionalRoleCode) {
        user.functionalRoleCode = functionalRoleCode;
        needsUpdate = true;
      }

      // If employeeId is not linked yet, try to link by email (case-insensitive)
      if (!user.employeeId) {
        this.logger.log(`User ${email} has no employeeId, attempting to link...`);
        const employee = await this.employeeRepository.findOne({
          where: { companyEmail: ILike(email), isActive: true },
        });
        if (employee) {
          user.employeeId = employee.id;
          needsUpdate = true;
          this.logger.log(`Linked existing user ${email} to employee ${employee.id}`);
        } else {
          this.logger.warn(`No employee found with companyEmail matching "${email}"`);
        }
      }

      if (needsUpdate) {
        user = await this.userRepository.save(user);
        this.logger.log(`Updated user: ${email} (oid: ${oid})`);
      }
    } else {
      // Auto-provision new user with default "Base Employee" operational role
      const defaultRole = await this.operationalRoleRepository.findOne({
        where: { name: 'Base Employee', isActive: true },
      });

      // Link to existing employee record by matching email (case-insensitive)
      const employee = await this.employeeRepository.findOne({
        where: { companyEmail: ILike(email), isActive: true },
      });

      user = this.userRepository.create({
        name,
        email,
        azureAdOid: oid,
        employeeId: employee ? employee.id : undefined,
        functionalRoleCode,
        operationalRoleIds: defaultRole ? [defaultRole.id] : [],
        isActive: true,
      });
      user = await this.userRepository.save(user);
      this.logger.log(`Auto-provisioned new user: ${email} (oid: ${oid}), employee: ${employee ? employee.employeeId : 'not linked'}, default role: ${defaultRole ? 'Base Employee' : 'none'}`);
    }

    // Resolve all permissions for this user
    const permissions = await this.resolvePermissions(user);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      azureAdOid: user.azureAdOid,
      employeeId: user.employeeId || null,
      functionalRoleCode: user.functionalRoleCode,
      operationalRoleIds: user.operationalRoleIds || [],
      permissions,
    };
  }

  /**
   * Resolves all unique permission codes for a user based on their
   * functional role and operational roles.
   */
  private async resolvePermissions(user: User): Promise<string[]> {
    const permissionCodes = new Set<string>();

    // 1. Permissions from functional role (includes approval permissions)
    if (user.functionalRoleCode) {
      const functionalRole = await this.functionalRoleRepository.findOne({
        where: { code: user.functionalRoleCode, isActive: true },
      });

      if (functionalRole) {
        // Functional roles grant all permissions in their domains
        const domainPermissions = await this.permissionRepository.find({
          where: { isActive: true },
        });

        for (const perm of domainPermissions) {
          if (functionalRole.domainCodes.includes(perm.domainCode)) {
            permissionCodes.add(perm.code);
          }
        }
      }
    }

    // 2. Permissions from operational roles
    if (user.operationalRoleIds && user.operationalRoleIds.length > 0) {
      for (const roleId of user.operationalRoleIds) {
        const opRole = await this.operationalRoleRepository.findOne({
          where: { id: roleId, isActive: true },
        });
        if (opRole && opRole.permissionCodes) {
          for (const code of opRole.permissionCodes) {
            permissionCodes.add(code);
          }
        }
      }
    }

    return Array.from(permissionCodes);
  }
}
