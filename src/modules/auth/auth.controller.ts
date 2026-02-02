import { Controller, Get, Post, Req, Logger } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuditService } from '../audit/audit.service';
import { CreateAuditLogDto } from '../../common/dto';

@Controller('api/auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * GET /api/auth/me
   *
   * Called by the frontend after MSAL login. The AzureAdGuard (applied globally)
   * validates the Bearer token and attaches decoded claims to request.user.
   *
   * Returns the full user object with resolved permissions.
   */
  @Get('me')
  async getMe(@Req() req: any) {
    const { oid, email, name, roles } = req.user;

    this.logger.log('=== /api/auth/me called ===');
    this.logger.log(`User: ${name} (${email})`);
    this.logger.log(`Roles received from req.user: ${JSON.stringify(roles)}`);
    this.logger.log('===========================');

    const user = await this.authService.getOrProvisionUser({ oid, email, name, roles });

    // Audit log the LOGIN event
    await this.auditService.log({
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      entityIdentifier: user.email,
      userName: user.name,
      userEmail: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: JSON.stringify({
        azureAdOid: oid,
        functionalRoleCode: user.functionalRoleCode,
      }),
      timestamp: new Date(),
    } as CreateAuditLogDto);

    return user;
  }

  /**
   * POST /api/auth/logout
   *
   * Called by the frontend before MSAL logoutRedirect().
   * Records the logout event in audit logs, then returns success.
   */
  @Post('logout')
  async logout(@Req() req: any) {
    const { oid, email, name } = req.user;

    this.logger.log(`=== /api/auth/logout called for ${name} (${email}) ===`);

    await this.auditService.log({
      action: 'LOGOUT',
      entityType: 'User',
      entityIdentifier: email,
      userName: name,
      userEmail: email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: JSON.stringify({ azureAdOid: oid }),
      timestamp: new Date(),
    } as CreateAuditLogDto);

    return { message: 'Logout recorded' };
  }
}
