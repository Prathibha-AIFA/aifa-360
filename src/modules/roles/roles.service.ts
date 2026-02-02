import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApprovalDomain, Permission, FunctionalRole, OperationalRole, User } from '../../common/entities';
import { CreateOperationalRoleDto, UpdateOperationalRoleDto, UpdateUserRolesDto, CreateUserDto } from '../../common/dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(ApprovalDomain) private domainRepo: Repository<ApprovalDomain>,
    @InjectRepository(Permission) private permissionRepo: Repository<Permission>,
    @InjectRepository(FunctionalRole) private functionalRoleRepo: Repository<FunctionalRole>,
    @InjectRepository(OperationalRole) private operationalRoleRepo: Repository<OperationalRole>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  // Approval Domains
  async getAllDomains() {
    return this.domainRepo.find({ where: { isActive: true } });
  }

  // Permissions
  async getAllPermissions() {
    return this.permissionRepo.find({ where: { isActive: true } });
  }

  async getNonApprovalPermissions() {
    return this.permissionRepo.find({ where: { isActive: true, isApproval: false } });
  }

  // Functional Roles (read-only)
  async getAllFunctionalRoles() {
    const roles = await this.functionalRoleRepo.find({ where: { isActive: true } });
    const usersCount = await Promise.all(
      roles.map(async (role) => {
        const count = await this.userRepo.count({ where: { functionalRoleCode: role.code } });
        return { ...role, users: count };
      })
    );
    return usersCount;
  }

  async getFunctionalRoleByCode(code: string) {
    const role = await this.functionalRoleRepo.findOne({ where: { code } });
    if (!role) throw new NotFoundException('Functional role not found');
    return role;
  }

  async getUsersByFunctionalRole(code: string) {
    await this.getFunctionalRoleByCode(code); // validates role exists
    return this.userRepo.find({
      where: { functionalRoleCode: code, isActive: true },
      order: { name: 'ASC' },
    });
  }

  // Operational Roles (CRUD)
  async getAllOperationalRoles() {
    return this.operationalRoleRepo.find({ order: { createdAt: 'DESC' } });
  }

  async getOperationalRoleById(id: number) {
    const role = await this.operationalRoleRepo.findOne({ where: { id } });
    if (!role) throw new NotFoundException('Operational role not found');
    return role;
  }

  async createOperationalRole(dto: CreateOperationalRoleDto) {
    // Validate permissions are non-approval only
    const permissions = await this.permissionRepo.find();
    const approvalPerms = permissions.filter(p => p.isApproval).map(p => p.code);
    const hasApprovalPerm = dto.permissionCodes.some(code => approvalPerms.includes(code));
    
    if (hasApprovalPerm) {
      throw new BadRequestException('Operational roles cannot include approval permissions');
    }

    const role = this.operationalRoleRepo.create(dto);
    return this.operationalRoleRepo.save(role);
  }

  async updateOperationalRole(id: number, dto: UpdateOperationalRoleDto) {
    const role = await this.getOperationalRoleById(id);
    
    if (dto.permissionCodes) {
      const permissions = await this.permissionRepo.find();
      const approvalPerms = permissions.filter(p => p.isApproval).map(p => p.code);
      const hasApprovalPerm = dto.permissionCodes.some(code => approvalPerms.includes(code));
      
      if (hasApprovalPerm) {
        throw new BadRequestException('Operational roles cannot include approval permissions');
      }
    }

    Object.assign(role, dto);
    return this.operationalRoleRepo.save(role);
  }

  async deleteOperationalRole(id: number) {
    const role = await this.getOperationalRoleById(id);
    await this.operationalRoleRepo.remove(role);
    return { message: 'Role deleted successfully' };
  }

  // Users
  async getAllUsers() {
    return this.userRepo.find({ where: { isActive: true }, order: { name: 'ASC' } });
  }

  async getUserById(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async createUser(dto: CreateUserDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new BadRequestException('Email already exists');
    
    const user = this.userRepo.create(dto);
    return this.userRepo.save(user);
  }

  async updateUserRoles(id: number, dto: UpdateUserRolesDto) {
    const user = await this.getUserById(id);

    if (dto.operationalRoleIds !== undefined) {
      user.operationalRoleIds = dto.operationalRoleIds;
    }

    return this.userRepo.save(user);
  }

  async addOperationalRoleToUser(userId: number, roleId: number) {
    const user = await this.getUserById(userId);
    await this.getOperationalRoleById(roleId);

    const roleIds = user.operationalRoleIds || [];
    // Use loose equality to handle type coercion between strings and numbers
    if (!roleIds.some(id => id == roleId)) {
      roleIds.push(roleId);
      user.operationalRoleIds = roleIds;
      return this.userRepo.save(user);
    }
    return user;
  }

  async removeOperationalRoleFromUser(userId: number, roleId: number) {
    const user = await this.getUserById(userId);
    const roleIds = user.operationalRoleIds || [];
    // Use loose inequality (!=) to handle type coercion between strings and numbers
    user.operationalRoleIds = roleIds.filter(id => id != roleId);
    return this.userRepo.save(user);
  }
}
