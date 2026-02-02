import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';

const IS_PUBLIC_KEY = 'isPublic';

/**
 * Custom decorator to mark routes as public (skip JWT validation).
 */
export const Public = () =>
  (target: any, key?: string, descriptor?: any) => {
    if (descriptor) {
      Reflect.defineMetadata(IS_PUBLIC_KEY, true, descriptor.value);
    } else {
      Reflect.defineMetadata(IS_PUBLIC_KEY, true, target);
    }
    return descriptor ?? target;
  };

@Injectable()
export class AzureAdGuard implements CanActivate {
  private readonly logger = new Logger(AzureAdGuard.name);
  private jwksClient: jwksRsa.JwksClient;

  constructor(private reflector: Reflector) {
    const tenantId = process.env.AZURE_AD_TENANT_ID;
    this.jwksClient = jwksRsa({
      jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
      cache: true,
      cacheMaxAge: 86400000, // 24 hours
      rateLimit: true,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.get<boolean>(
      IS_PUBLIC_KEY,
      context.getHandler(),
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = await this.validateToken(token);

      // Extract user information from token
      const email = decoded.preferred_username || decoded.email || decoded.upn;
      const roles = decoded.roles || [];

      // Log the decoded token claims for debugging
      this.logger.log('=== Azure AD Token Decoded ===');
      this.logger.log(`User: ${decoded.name} (${email})`);
      this.logger.log(`Azure OID: ${decoded.oid}`);
      this.logger.log(`Roles from Azure AD: ${JSON.stringify(roles)}`);
      this.logger.log(`Full decoded token: ${JSON.stringify(decoded, null, 2)}`);
      this.logger.log('==============================');

      // Attach decoded token claims to request for downstream use
      request.user = {
        oid: decoded.oid,
        email: email,
        name: decoded.name,
        roles: roles,
      };
      return true;
    } catch (error) {
      this.logger.warn(`Token validation failed: ${error.message}`);
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private async validateToken(token: string): Promise<any> {
    const tenantId = process.env.AZURE_AD_TENANT_ID;
    const clientId = process.env.AZURE_AD_CLIENT_ID;

    // Decode header to get key ID
    const decodedHeader = jwt.decode(token, { complete: true });
    if (!decodedHeader) {
      throw new Error('Unable to decode token');
    }

    // Get the signing key from Azure AD JWKS endpoint
    const key = await this.jwksClient.getSigningKey(decodedHeader.header.kid);
    const signingKey = key.getPublicKey();

    // Verify and decode the token
    return jwt.verify(token, signingKey, {
      algorithms: ['RS256'],
      audience: [`api://${clientId}`, clientId],
      issuer: [
        `https://login.microsoftonline.com/${tenantId}/v2.0`,
        `https://sts.windows.net/${tenantId}/`,
      ],
    });
  }
}
