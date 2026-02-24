import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class PasswordGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const adminPassword = request.headers['x-admin-password'];
    const expectedPassword = process.env.ADMIN_PASSWORD || 'admin123456';

    if (!adminPassword) {
      throw new UnauthorizedException('Missing X-Admin-Password header');
    }

    if (adminPassword !== expectedPassword) {
      throw new UnauthorizedException('Invalid admin password');
    }

    return true;
  }
}
