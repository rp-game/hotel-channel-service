import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);
  
  constructor(private configService: ConfigService) {
    const jwtSecret = configService.get<string>('JWT_SECRET');
    
    // Log JWT configuration (without exposing the actual secret)
    console.log('JWT Strategy initialized with secret:', jwtSecret ? '[SECRET PROVIDED]' : '[SECRET MISSING]');
    
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret || 'your_jwt_secret_key_here', // Fallback to a default if not provided
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    // Log validation attempt
    this.logger.debug(`JWT validation for user: ${payload.email}, roles: ${JSON.stringify(payload.roles || [])}`);
    
    // Trả về payload để NestJS tự động gắn vào request.user
    return {
      sub: payload.sub,
      email: payload.email,
      fullName: payload.fullName,
      roles: payload.roles || [],
      tenantId: payload.tenantId,
      hotelId: payload.hotelId,
      iat: payload.iat,
      exp: payload.exp,
      jti: payload.jti,
      iss: payload.iss,
      aud: payload.aud
    };
  }
}
