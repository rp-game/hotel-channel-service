/**
 * Interface for Casbin information attached to request
 */

export interface CasbinInfo {
  resource: string;  // Resource being accessed
  action: string;    // Action being performed
  tenant?: string;   // Tenant ID if applicable
  hotel?: string;    // Hotel ID if applicable
}
