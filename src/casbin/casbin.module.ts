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
      global: true,  // Make this module global
      imports: [ConfigModule],
      controllers: [CasbinController],
      providers: [
        {
          provide: CASBIN_ENFORCER,
          inject: [ConfigService],
          useFactory: async (configService: ConfigService) => {
            const { newEnforcer, newModel } = require('casbin');
            
            // Tạo model inline thay vì đọc từ file
            const model = newModel();
            model.addDef('r', 'r', 'sub, obj, act, tenant');
            model.addDef('p', 'p', 'sub, obj, act, tenant');
            model.addDef('g', 'g', '_, _');
            model.addDef('e', 'e', 'some(where (p.eft == allow))');
            model.addDef('m', 'm', 'g(r.sub, p.sub) && (r.obj == p.obj || p.obj == "*") && (r.act == p.act || p.act == "*") && (r.tenant == p.tenant || p.tenant == "*")');
            
            // Sử dụng newEnforcer với model inline
            const enforcer = await newEnforcer(model);
            
            // Thêm policies cơ bản cho testing
            await enforcer.addPolicy('SYSTEM_ADMIN', '*', '*', '*');
            await enforcer.addPolicy('HOTEL_MANAGER', 'ROOM', '*', '*');
            await enforcer.addPolicy('HOTEL_MANAGER', 'BOOKING', '*', '*');
            await enforcer.addPolicy('HOTEL_MANAGER', 'INVENTORY', '*', '*');
            
            return enforcer;
          },
        },
        CasbinService,
      ],
      exports: [CasbinService, CASBIN_ENFORCER],
    };
  }
}
