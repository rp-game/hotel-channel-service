import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CasbinInfo } from '../casbin/interfaces/casbin-info.interface';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      casbinInfo?: CasbinInfo;
    }
  }
}
