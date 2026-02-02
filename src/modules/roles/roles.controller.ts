import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, UseInterceptors } from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateOperationalRoleDto, UpdateOperationalRoleDto, UpdateUserRolesDto, CreateUserDto } from '../../common/dto';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

@Controller('api/roles')
@UseInterceptors(EnhancedAuditInterceptor)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  // Approval Domains
  @Get('domains')
  getAllDomains() {
    return this.rolesService.getAllDomains();
  }

  // Permissions
  @Get('permissions')
  getAllPermissions() {
    return this.rolesService.getAllPermissions();
  }

  @Get('permissions/non-approval')
  getNonApprovalPermissions() {
    return this.rolesService.getNonApprovalPermissions();
  }

  // Functional Roles (read-only)
  @Get('functional')
  getAllFunctionalRoles() {
    return this.rolesService.getAllFunctionalRoles();
  }

  @Get('functional/:code')
  getFunctionalRoleByCode(@Param('code') code: string) {
    return this.rolesService.getFunctionalRoleByCode(code);
  }

  @Get('functional/:code/users')
  getUsersByFunctionalRole(@Param('code') code: string) {
    return this.rolesService.getUsersByFunctionalRole(code);
  }

  // Operational Roles (CRUD)
  @Get('operational')
  getAllOperationalRoles() {
    return this.rolesService.getAllOperationalRoles();
  }

  @Get('operational/:id')
  getOperationalRoleById(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.getOperationalRoleById(id);
  }

  @Post('operational')
  createOperationalRole(@Body() dto: CreateOperationalRoleDto) {
    return this.rolesService.createOperationalRole(dto);
  }

  @Put('operational/:id')
  updateOperationalRole(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOperationalRoleDto) {
    return this.rolesService.updateOperationalRole(id, dto);
  }

  @Delete('operational/:id')
  deleteOperationalRole(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.deleteOperationalRole(id);
  }

  // Users
  @Get('users')
  getAllUsers() {
    return this.rolesService.getAllUsers();
  }

  @Get('users/:id')
  getUserById(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.getUserById(id);
  }

  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.rolesService.createUser(dto);
  }

  @Put('users/:id/roles')
  updateUserRoles(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserRolesDto) {
    return this.rolesService.updateUserRoles(id, dto);
  }

  @Post('users/:userId/operational-roles/:roleId')
  addOperationalRoleToUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('roleId', ParseIntPipe) roleId: number,
  ) {
    return this.rolesService.addOperationalRoleToUser(userId, roleId);
  }

  @Delete('users/:userId/operational-roles/:roleId')
  removeOperationalRoleFromUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('roleId', ParseIntPipe) roleId: number,
  ) {
    return this.rolesService.removeOperationalRoleFromUser(userId, roleId);
  }
}
