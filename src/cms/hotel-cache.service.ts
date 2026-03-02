import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';
import { USER_SERVICE } from './cms.constants';

interface HotelCacheEntry {
  id: string;
  slug: string;
  code: number;
  name: string;
  type: string;
  isActive: boolean;
}

/**
 * Hotel Cache Service
 * Adapted from Riptik's organizer cache pattern
 *
 * Caches hotel/tenant data by slug for fast lookups
 * with NATS fallback for cache misses
 */
@Injectable()
export class HotelCacheService implements OnModuleInit {
  private readonly logger = new Logger(HotelCacheService.name);
  private readonly cache = new Map<string, HotelCacheEntry>();

  constructor(
    @Inject(USER_SERVICE) private userServiceClient: ClientProxy,
  ) {}

  async onModuleInit() {
    // Preload hotels on startup (adapted from Riptik's organizer cache)
    await this.preloadCache();
  }

  /**
   * Preload all hotels into cache on service startup
   */
  private async preloadCache() {
    try {
      this.logger.log('Preloading hotel cache...');

      const response = await firstValueFrom(
        this.userServiceClient
          .send('tenants.findAll', { filters: {} })
          .pipe(timeout(5000)),
      );

      if (response.success && Array.isArray(response.data)) {
        response.data.forEach((hotel: HotelCacheEntry) => {
          if (hotel.slug) {
            this.cache.set(hotel.slug, hotel);
          }
        });
        this.logger.log(`✅ Preloaded ${this.cache.size} hotels into cache`);
      } else {
        this.logger.warn('Failed to preload hotel cache: Invalid response');
      }
    } catch (error) {
      this.logger.error('Failed to preload hotel cache:', error.message);
      // Don't fail startup if preload fails - cache will populate on-demand
    }
  }

  /**
   * Get hotel by slug with cache and NATS fallback
   * @param slug Hotel slug (e.g., 'grand-hotel-hanoi')
   * @returns Hotel data or null if not found
   */
  async getBySlug(slug: string): Promise<HotelCacheEntry | null> {
    // Check cache first
    let hotel = this.cache.get(slug);

    if (!hotel) {
      // Cache miss - fetch from NATS
      this.logger.debug(`Cache miss for hotel slug: ${slug}, fetching from user-service`);

      try {
        const response = await firstValueFrom(
          this.userServiceClient
            .send('tenant.findBySlug', { slug })
            .pipe(timeout(3000)),
        );

        if (response.success && response.data) {
          hotel = response.data;
          // Update cache (only if hotel is defined)
          if (hotel) {
            this.cache.set(slug, hotel);
            this.logger.debug(`Cached hotel: ${slug}`);
          }
        } else {
          this.logger.warn(`Hotel not found: ${slug}`);
          return null;
        }
      } catch (error) {
        this.logger.error(`Failed to fetch hotel ${slug}:`, error.message);
        return null;
      }
    }

    return hotel || null;
  }

  getById(id: string): HotelCacheEntry | null {
    for (const entry of this.cache.values()) {
      if (entry.id === id) return entry;
    }
    return null;
  }

  /**
   * Invalidate cache entry for a hotel slug
   * Call this after hotel updates
   * @param slug Hotel slug to invalidate
   */
  invalidate(slug: string) {
    this.cache.delete(slug);
    this.logger.log(`Invalidated cache for hotel: ${slug}`);
  }

  /**
   * Clear entire cache
   * Useful for testing or full refresh
   */
  clearAll() {
    this.cache.clear();
    this.logger.log('Cleared all hotel cache');
  }

  /**
   * Get cache statistics
   * @returns Cache size and keys
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}
