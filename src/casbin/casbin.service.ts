import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

// Helper function for pagination
function paginateArray<T>(items: T[], page?: number, limit?: number): T[] {
  if (page && limit && page > 0 && limit > 0) {
    const startIndex = (page - 1) * limit;
    return items.slice(startIndex, startIndex + limit);
  }
  return items; // Return all if pagination params are invalid or not provided
}
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class CasbinService implements OnModuleInit {
  private enforcer: any; // Sử dụng any để tránh lỗi TypeScript với Casbin API
  private readonly logger = new Logger(CasbinService.name);

  constructor() {}

  async onModuleInit() {
    try {
      // Khởi tạo Casbin Enforcer
      const modelPath = path.join(process.cwd(), 'src/casbin/model/model.conf');
      const policyPath = path.join(process.cwd(), 'src/casbin/model/policy.csv');
      
      // Đảm bảo thư mục tồn tại
      const modelDir = path.dirname(modelPath);
      if (!fs.existsSync(modelDir)) {
        fs.mkdirSync(modelDir, { recursive: true });
      }
      
      // Tạo file model.conf nếu chưa tồn tại
      if (!fs.existsSync(modelPath)) {
        const modelContent = `
[request_definition]
r = sub, obj, act, tenant, hotel

[policy_definition]
p = sub, obj, act, tenant, hotel

[role_definition]
g = _, _

[policy_effect]
e = some(where (p.eft == allow))

[matchers]
m = g(r.sub, p.sub) && r.obj == p.obj && r.act == p.act && (r.tenant == p.tenant || p.tenant == '*') && (r.hotel == p.hotel || p.hotel == '*')
`;
        fs.writeFileSync(modelPath, modelContent);
      }
      
      // Tạo file policy.csv nếu chưa tồn tại
      if (!fs.existsSync(policyPath)) {
        fs.writeFileSync(policyPath, '');
      }
      
      // Sử dụng require để tránh các vấn đề với TypeScript
      const { newEnforcer } = require('casbin');
      this.enforcer = await newEnforcer(modelPath, policyPath);
      
      this.logger.log('Casbin initialized successfully');
    } catch (error) {
      this.logger.error(`Failed to initialize Casbin: ${error.message}`, error.stack);
      throw error;
    }
  }

  async checkPermission(sub: string, obj: string, act: string, tenant?: string, hotel?: string): Promise<boolean> {
    try {
      // Nếu không có tenant hoặc hotel, sử dụng '*' để đại diện cho tất cả
      const tenantValue = tenant || '*';
      const hotelValue = hotel || '*';
      return await this.enforcer.enforce(sub, obj, act, tenantValue, hotelValue);
    } catch (error) {
      this.logger.error(`Error checking permission: ${error.message}`, error.stack);
      return false;
    }
  }

  async addPolicy(sub: string, obj: string, act: string, tenant: string = '*', hotel: string = '*'): Promise<boolean> {
    try {
      return await this.enforcer.addPolicy(sub, obj, act, tenant, hotel);
    } catch (error) {
      this.logger.error(`Error adding policy: ${error.message}`, error.stack);
      return false;
    }
  }

  async removePolicy(sub: string, obj: string, act: string, tenant: string = '*', hotel: string = '*'): Promise<boolean> {
    try {
      return await this.enforcer.removePolicy(sub, obj, act, tenant, hotel);
    } catch (error) {
      this.logger.error(`Error removing policy: ${error.message}`, error.stack);
      return false;
    }
  }

  async addRoleForUser(user: string, role: string): Promise<boolean> {
    try {
      return await this.enforcer.addGroupingPolicy(user, role);
    } catch (error) {
      this.logger.error(`Error adding role for user: ${error.message}`, error.stack);
      return false;
    }
  }

  async removeRoleForUser(user: string, role: string): Promise<boolean> {
    try {
      return await this.enforcer.removeGroupingPolicy(user, role);
    } catch (error) {
      this.logger.error(`Error removing role for user: ${error.message}`, error.stack);
      return false;
    }
  }

  async getRolesForUser(user: string, options?: { page?: number, limit?: number }): Promise<string[]> {
    try {
      const allRoles = await this.enforcer.getRolesForUser(user);
      return paginateArray(allRoles, options?.page, options?.limit);
    } catch (error) {
      this.logger.error(`Error getting roles for user: ${error.message}`, error.stack);
      return [];
    }
  }

  async getUsersForRole(role: string, options?: { page?: number, limit?: number }): Promise<string[]> {
    try {
      const allUsers = await this.enforcer.getUsersForRole(role);
      return paginateArray(allUsers, options?.page, options?.limit);
    } catch (error) {
      this.logger.error(`Error getting users for role: ${error.message}`, error.stack);
      return [];
    }
  }

  async hasRoleForUser(user: string, role: string): Promise<boolean> {
    try {
      // Sử dụng getRolesForUser và kiểm tra xem role có trong danh sách không
      const roles = await this.getRolesForUser(user);
      return roles.includes(role);
    } catch (error) {
      this.logger.error(`Error checking role for user: ${error.message}`, error.stack);
      return false;
    }
  }

  // Lấy tất cả policies
  async getAllPolicies(options?: { page?: number, limit?: number }): Promise<string[][]> {
    try {
      const allPolicies = await this.enforcer.getPolicy();
      return paginateArray(allPolicies, options?.page, options?.limit);
    } catch (error) {
      this.logger.error(`Error getting all policies: ${error.message}`, error.stack);
      return [];
    }
  }

  // Lấy policies cho một user cụ thể
  async getPoliciesForUser(user: string, options?: { page?: number, limit?: number }): Promise<string[][]> {
    try {
      const userPolicies = await this.enforcer.getFilteredPolicy(0, user);
      return paginateArray(userPolicies, options?.page, options?.limit);
    } catch (error) {
      this.logger.error(`Error getting policies for user: ${error.message}`, error.stack);
      return [];
    }
  }

  // Lấy policies cho một tenant cụ thể
  async getPoliciesForTenant(tenant: string, options?: { page?: number, limit?: number }): Promise<string[][]> {
    try {
      const tenantPolicies = await this.enforcer.getFilteredPolicy(3, tenant);
      return paginateArray(tenantPolicies, options?.page, options?.limit);
    } catch (error) {
      this.logger.error(`Error getting policies for tenant: ${error.message}`, error.stack);
      return [];
    }
  }

  // Lấy policies cho một hotel cụ thể
  async getPoliciesForHotel(hotel: string): Promise<string[][]> {
    try {
      return await this.enforcer.getFilteredPolicy(4, hotel);
    } catch (error) {
      this.logger.error(`Error getting policies for hotel: ${error.message}`, error.stack);
      return [];
    }
  }

  // Xóa tất cả policies
  async clearAllPolicies(): Promise<boolean> {
    try {
      await this.enforcer.clearPolicy();
      this.logger.log('All policies cleared successfully');
      return true;
    } catch (error) {
      this.logger.error(`Error clearing all policies: ${error.message}`, error.stack);
      return false;
    }
  }

  // Lưu policies vào file
  async savePolicy(): Promise<boolean> {
    try {
      await this.enforcer.savePolicy();
      this.logger.log('Policies saved successfully');
      return true;
    } catch (error) {
      this.logger.error(`Error saving policies: ${error.message}`, error.stack);
      return false;
    }
  }
}
