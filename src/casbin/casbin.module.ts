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
            const { newEnforcer } = require('casbin');
            
            // Load từ file model.conf và policy.csv
            const modelPath = path.join(process.cwd(), 'src/casbin/model/model.conf');
            const policyPath = path.join(process.cwd(), 'src/casbin/model/policy.csv');
            
            const enforcer = await newEnforcer(modelPath, policyPath);
            
            return enforcer;
          },
        },
        CasbinService,
      ],
      exports: [CasbinService, CASBIN_ENFORCER],
    };
  }
}
