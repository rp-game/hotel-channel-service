/**
 * E2E tests: CMS Content — Articles & Pages
 *
 * Covers:
 *   1. Create an article (blog post)
 *   2. List articles  → newly created article appears
 *   3. Create a page
 *   4. List pages     → newly created page appears
 *
 * Seed data (from seeders):
 *   Manager:     manager@grandhotelchain.com / abc@1234
 *   Hotel slug:  grand-hotel-hanoi
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL    = process.env.API_URL ?? 'http://localhost:3000/api';
const HOTEL_SLUG  = 'grand-hotel-hanoi';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Unique suffix so parallel runs don't collide */
const RUN_ID = Date.now();

function articleSlug() { return `e2e-article-${RUN_ID}`; }
function pageSlug()    { return `e2e-page-${RUN_ID}`; }

// ─── Suite ──────────────────────────────────────────────────────────────────

describe('CMS Content — Articles & Pages (e2e)', () => {
  let client: AxiosInstance;
  let token: string;

  // IDs created during the run — used for cleanup & assertions
  let createdArticleId: string;
  let createdPageId: string;

  // ── Auth ──────────────────────────────────────────────────────────────────

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(res.status).toBe(200);
    token = res.data.access_token ?? res.data.accessToken;
    expect(token).toBeTruthy();

    client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  });

  // ── Cleanup ───────────────────────────────────────────────────────────────

  afterAll(async () => {
    if (createdArticleId) {
      await client.delete(`/hotels/${HOTEL_SLUG}/cms/articles/${createdArticleId}`);
    }
    if (createdPageId) {
      await client.delete(`/hotels/${HOTEL_SLUG}/cms/pages/${createdPageId}`);
    }
  });

  // ── 1. Create article ─────────────────────────────────────────────────────

  describe('Article', () => {
    it('should create an article (blog post)', async () => {
      const res = await client.post(`/hotels/${HOTEL_SLUG}/cms/articles`, {
        slug: articleSlug(),
        title: { en: 'E2E Test Article', vi: 'Bài viết E2E' },
        content: { en: '<p>Hello from E2E</p>', vi: '<p>Xin chào từ E2E</p>' },
        excerpt: { en: 'Short excerpt', vi: 'Trích đoạn ngắn' },
        type: 'blog',
        status: 'draft',
        is_featured: false,
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.slug).toBe(articleSlug());
      expect(res.data.status).toBe('draft');

      createdArticleId = res.data.id;
    });

    // ── 2. List articles ────────────────────────────────────────────────────

    it('should list articles and include the newly created one', async () => {
      const res = await client.get(`/hotels/${HOTEL_SLUG}/cms/articles`, {
        params: { limit: 100, offset: 0 },
      });

      expect(res.status).toBe(200);

      // Support both { articles: [...] } and { data: [...] } response shapes
      const items: any[] = res.data.articles ?? res.data.data ?? res.data;
      expect(Array.isArray(items)).toBe(true);

      const found = items.find((a: any) => a.id === createdArticleId);
      expect(found).toBeDefined();
      expect(found.slug).toBe(articleSlug());
    });

    it('should list articles filtered by status=draft and include the article', async () => {
      const res = await client.get(`/hotels/${HOTEL_SLUG}/cms/articles`, {
        params: { status: 'draft', limit: 100 },
      });

      expect(res.status).toBe(200);

      const items: any[] = res.data.articles ?? res.data.data ?? res.data;
      const found = items.find((a: any) => a.id === createdArticleId);
      expect(found).toBeDefined();
    });
  });

  // ── 3. Create page ────────────────────────────────────────────────────────

  describe('Page', () => {
    it('should create a page for the hotel', async () => {
      const res = await client.post(`/hotels/${HOTEL_SLUG}/cms/pages`, {
        slug: pageSlug(),
        title: { en: 'E2E Test Page', vi: 'Trang E2E' },
        content: { en: '<p>Page content</p>', vi: '<p>Nội dung trang</p>' },
        status: 'draft',
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.slug).toBe(pageSlug());
      expect(res.data.status).toBe('draft');

      createdPageId = res.data.id;
    });

    // ── 4. List pages ───────────────────────────────────────────────────────

    it('should list pages and include the newly created one', async () => {
      const res = await client.get(`/hotels/${HOTEL_SLUG}/cms/pages`, {
        params: { limit: 100, offset: 0 },
      });

      expect(res.status).toBe(200);

      const items: any[] = res.data.pages ?? res.data.data ?? res.data;
      expect(Array.isArray(items)).toBe(true);

      const found = items.find((p: any) => p.id === createdPageId);
      expect(found).toBeDefined();
      expect(found.slug).toBe(pageSlug());
    });

    it('should list pages filtered by status=draft and include the page', async () => {
      const res = await client.get(`/hotels/${HOTEL_SLUG}/cms/pages`, {
        params: { status: 'draft', limit: 100 },
      });

      expect(res.status).toBe(200);

      const items: any[] = res.data.pages ?? res.data.data ?? res.data;
      const found = items.find((p: any) => p.id === createdPageId);
      expect(found).toBeDefined();
    });
  });
});
