/**
 * Interface for Casbin information attached to request
 */

export interface CasbinInfo {
  resource: string;
  action: string;
  tenant?: string;
  hotel?: string;
  isOwnerOnly?: boolean;
}
