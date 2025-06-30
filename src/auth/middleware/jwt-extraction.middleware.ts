import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtExtractionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(JwtExtractionMiddleware.name);
  
  constructor(private jwtService: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    this.logger.debug(`JWT Extraction - Auth header present: ${!!authHeader}`);
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        this.logger.debug('JWT Extraction - Token extracted, attempting to verify');
        const payload = this.jwtService.verify(token) as JwtPayload;
        this.logger.debug(`JWT Extraction - Token verified successfully for user: ${payload.email}`);
        
        // Thêm thông tin từ JWT vào request
        req['user'] = payload;
        this.logger.debug(`JWT Extraction - User payload attached: ${JSON.stringify(payload)}`);
        
        // Thêm các thông tin cụ thể vào headers để các microservice khác có thể sử dụng
        if (payload.sub) {
          req.headers['x-user-id'] = payload.sub;
        }
        
        if (payload.email) {
          req.headers['x-user-email'] = payload.email;
        }
        
        if (payload.roles && Array.isArray(payload.roles)) {
          req.headers['x-user-roles'] = payload.roles.join(',');
          this.logger.debug(`JWT Extraction - User roles: ${payload.roles.join(',')}`);
        }
        
        if (payload.tenantId) {
          req.headers['x-tenant-id'] = payload.tenantId;
        }
        
        if (payload.hotelId) {
          req.headers['x-hotel-id'] = payload.hotelId;
        }
      } catch (error) {
        // Nếu token không hợp lệ, không thêm thông tin vào request
        // Các guard sẽ xử lý việc từ chối truy cập sau đó
        this.logger.error(`JWT Extraction - Token verification failed: ${error.message}`);
      }
    }
    
    next();
  }
}
