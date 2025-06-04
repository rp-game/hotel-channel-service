import { Module, DynamicModule } from '@nestjs/common';
import { CasbinService } from './casbin.service';
import { CasbinController } from './casbin.controller';
import { CASBIN_ENFORCER } from './casbin.constants';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Enforcer } from 'casbin';
import * as path from 'path';

@Module({})
export class CasbinModule {
  static register(): DynamicModule {
    return {
      module: CasbinModule,
      imports: [ConfigModule],
      controllers: [CasbinController],
      providers: [
        {
          provide: CASBIN_ENFORCER,
          inject: [ConfigService],
          useFactory: async (configService: ConfigService) => {
            const modelPath = path.resolve(__dirname, '../config/rbac_model.conf');
            // Sử dụng Enforcer constructor thay vì newEnforcer
            const enforcer = new Enforcer(modelPath);
            
            // Tải policy từ auth service hoặc từ file
            // Có thể sử dụng Redis adapter nếu cần
            
            return enforcer;
          },
        },
        CasbinService,
      ],
      exports: [CasbinService],
    };
  }
}
