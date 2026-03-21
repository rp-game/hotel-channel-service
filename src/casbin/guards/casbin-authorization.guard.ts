import { Injectable, CanActivate, ExecutionContext, Inject, Logger, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CASBIN_ENFORCER } from '../casbin.constants';
import { Enforcer } from 'casbin';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Injectable()
export class CasbinAuthorizationGuard implements CanActivate {
  private readonly logger = new Logger(CasbinAuthorizationGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Inject(CASBIN_ENFORCER) private readonly enforcer: Enforcer,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const resource = this.reflector.getAllAndOverride<string>('resource', [
      context.getHandler(),
      context.getClass(),
    ]);

    const action = this.reflector.getAllAndOverride<string>('action', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!resource || !action) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    // No user (public endpoints like login) — create guest context
    if (!user) {
      const guestUser: JwtPayload = {
        sub: 'guest',
        email: 'guest@system',
        roles: ['guest'],
        tenantId: '*',
        hotelId: '*',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
      request.user = guestUser;
      // Guest enforces with wildcard — casbin policy for 'guest' role handles access
      const allowed = await this.enforcer.enforce('guest', resource, action, '*', '*');
      if (allowed) {
        request.isOwnerOnly = false;
        return true;
      }
      throw new ForbiddenException('Authentication required');
    }

    if (!user.roles || user.roles.length === 0) {
      throw new ForbiddenException('User has no roles assigned');
    }

    // Resolve 'my' keyword for tenant/hotel
    const reqTenantId = request.query?.tenantId || request.body?.tenantId || request.params?.tenantId;
    const reqHotelId = request.query?.hotelId || request.body?.hotelId || request.params?.hotelId;
    const rTenant = (!reqTenantId || user.tenantId === reqTenantId) ? 'my' : 'no';
    const rHotel = (!reqHotelId || user.hotelId === reqHotelId) ? 'my' : 'no';

    // Enforce: 1 call per role
    for (const role of user.roles) {
      const allowed = await this.enforcer.enforce(role, resource, action, rTenant, rHotel);
      if (allowed) {
        // Read scope from matched policy (column 6) to set isOwnerOnly
        const policies = await this.enforcer.getFilteredPolicy(0, role, resource);
        const matchedPolicy = policies.find(p =>
          (p[2] === action || p[2] === '*'),
        );
        request.isOwnerOnly = matchedPolicy?.[5] === 'own';

        this.logger.log(
          `${role} allowed ${action} ${resource} (tenant=${rTenant}, hotel=${rHotel}, ownerOnly=${request.isOwnerOnly})`,
        );
        return true;
      }
    }

    this.logger.warn(
      `User ${user.sub} [${user.roles.join(',')}] denied ${action} ${resource} (tenant=${rTenant}, hotel=${rHotel})`,
    );
    throw new ForbiddenException(`You do not have permission to ${action} ${resource}`);
  }
}
