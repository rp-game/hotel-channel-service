declare module 'casbin' {
  export class Enforcer {
    constructor(...params: any[]);
    enforce(...params: any[]): Promise<boolean>;
    addPolicy(...params: any[]): Promise<boolean>;
    removePolicy(...params: any[]): Promise<boolean>;
    addRoleForUser(user: string, role: string, ...domain: string[]): Promise<boolean>;
    removeRoleForUser(user: string, role: string, ...domain: string[]): Promise<boolean>;
    getRolesForUser(user: string, ...domain: string[]): Promise<string[]>;
    getUsersForRole(role: string, ...domain: string[]): Promise<string[]>;
    getPolicy(): Promise<string[][]>;
    getFilteredPolicy(fieldIndex: number, ...fieldValues: string[]): Promise<string[][]>;
    getAdapter(): any;
    getModel(): any;
  }

  export class newEnforcer {
    static newEnforcer(...params: any[]): Promise<Enforcer>;
  }

  export class newModel {
    static newModelFromString(text: string): any;
    static newModelFromFile(filePath: string): any;
  }

  export class StringAdapter {
    constructor(policy: string);
  }

  export class FileAdapter {
    constructor(filePath: string);
  }
}

declare module '@nestjs/casbin' {
  import { DynamicModule } from '@nestjs/common';
  import { Enforcer } from 'casbin';

  export interface CasbinModuleOptions {
    model: string;
    adapter: any;
    enforcerProvider?: any;
  }

  export class CasbinModule {
    static register(options: CasbinModuleOptions): DynamicModule;
    static registerAsync(options: any): DynamicModule;
  }

  export const CASBIN_ENFORCER: symbol;
}

declare module 'casbin-redis-adapter' {
  import { Adapter } from 'casbin';
  import Redis from 'ioredis';

  export class RedisAdapter implements Adapter {
    constructor(redis: Redis.Redis, options?: any);
  }
}
