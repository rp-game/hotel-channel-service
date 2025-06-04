import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtExtractionMiddleware implements NestMiddleware {
  constructor(private jwtService: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const payload = this.jwtService.verify(token) as JwtPayload;
        
        // Thêm thông tin từ JWT vào request
        req['user'] = payload;
        
        // Thêm các thông tin cụ thể vào headers để các microservice khác có thể sử dụng
        if (payload.sub) {
          req.headers['x-user-id'] = payload.sub;
        }
        
        if (payload.email) {
          req.headers['x-user-email'] = payload.email;
        }
        
        if (payload.roles && Array.isArray(payload.roles)) {
          req.headers['x-user-roles'] = payload.roles.join(',');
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
      }
    }
    
    next();
  }
}
