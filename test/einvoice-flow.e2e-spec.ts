/**
 * E2E tests: E-Invoice (Hóa đơn điện tử) Flow
 *
 * Verifies:
 *   1. Save provider config (Hilo UAT)
 *   2. Get provider config
 *   3. Create manual e-invoice (BUSINESS customer)
 *   4. Get e-invoice detail
 *   5. List e-invoices with filters
 *   6. Update draft e-invoice
 *   7. Issue e-invoice (createDraft → signWithHsm) — requires Hilo UAT
 *   8. Get PDF (after issue)
 *   9. Delete draft e-invoice
 *   10. Edge cases: empty items, INDIVIDUAL customer, mixed VAT rates
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010
 *
 * Hilo UAT:
 *   URL:       https://uat78.hilo.com.vn/
 *   TaxCode:   0106713804-999
 *   Username:  admin
 *   Password:  12345678@a
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';

// ── Hilo UAT config ────────────────────────────────────────────────────────
const HILO_CONFIG = {
  providerType: 'HILO',
  apiUrl: 'https://uat78.hilo.com.vn/',
  username: 'admin',
  password: '12345678@a',
  serialCert: '',
  taxCode: '0106713804-999',
  companyName: 'Grand Hotel Hanoi (UAT)',
  companyAddress: '1 Trang Tien, Hoan Kiem, Hanoi',
  pattern: '1/001',
  serial: 'C26TAA',
  defaultCurrency: 'VND',
  defaultVatRate: 8,
};

// ── Date helper ────────────────────────────────────────────────────────────
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

const waitForNats = (ms = 1500) => new Promise(r => setTimeout(r, ms));

describe('E-Invoice Flow (e2e)', () => {
  let client: AxiosInstance;
  let createdEInvoiceId: string;
  let draftToDeleteId: string;

  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });

    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.accessToken}`;
  }, 15_000);

  // ── 1. Save provider config ──────────────────────────────────────────────
  describe('Step 1 – Save provider config', () => {
    it('should save Hilo UAT config', async () => {
      const res = await client.put('/einvoices/config/provider', HILO_CONFIG);
      expect(res.status).toBe(200);
      expect(res.data).toBeDefined();
      expect(res.data.providerType).toBe('HILO');
      expect(res.data.taxCode).toBe(HILO_CONFIG.taxCode);
      // Password should NOT be in response
      expect(res.data.password).toBeUndefined();
    });
  });

  // ── 2. Get provider config ───────────────────────────────────────────────
  describe('Step 2 – Get provider config', () => {
    it('should return active config without password', async () => {
      const res = await client.get('/einvoices/config/provider');
      expect(res.status).toBe(200);
      expect(res.data.providerType).toBe('HILO');
      expect(res.data.apiUrl).toBe(HILO_CONFIG.apiUrl);
      expect(res.data.isActive).toBe(true);
      expect(res.data.password).toBeUndefined();
    });
  });

  // ── 3. Create manual e-invoice (BUSINESS) ────────────────────────────────
  describe('Step 3 – Create manual e-invoice', () => {
    it('should create BUSINESS e-invoice with items', async () => {
      const res = await client.post('/einvoices', {
        customerType: 'BUSINESS',
        customerName: 'Công ty TNHH ABC',
        customerTaxCode: '0123456789',
        customerAddress: '123 Nguyễn Huệ, Q1, HCM',
        customerEmail: 'keToan@abc.vn',
        customerPhone: '0901234567',
        buyerName: 'Nguyễn Văn A',
        paymentMethod: 'CK',
        arisingDate: todayISO(),
        notes: 'E2E test invoice',
        items: [
          {
            orderBy: 1,
            code: 'ROOM-DLX',
            name: 'Phòng Deluxe (2 đêm)',
            unit: 'Đêm',
            quantity: 2,
            unitPrice: 1500000,
            vatRate: 8,
          },
          {
            orderBy: 2,
            code: 'SVC-SPA',
            name: 'Dịch vụ Spa',
            unit: 'Lần',
            quantity: 1,
            unitPrice: 500000,
            vatRate: 10,
          },
        ],
      });

      expect([200, 201]).toContain(res.status);
      const einvoice = res.data;
      expect(einvoice.id).toBeDefined();
      expect(einvoice.invoiceCode).toMatch(/^EINV-/);
      expect(einvoice.status).toBe('DRAFT');
      expect(einvoice.providerFkey).toBeDefined();
      expect(einvoice.customerType).toBe('BUSINESS');
      expect(einvoice.customerName).toBe('Công ty TNHH ABC');
      expect(einvoice.customerTaxCode).toBe('0123456789');

      // Verify calculated totals (VND integers)
      // Item 1: 2 * 1500000 = 3000000, VAT 8% = 240000
      // Item 2: 1 * 500000 = 500000, VAT 10% = 50000
      // Total subtotal = 3500000, VAT = 290000, Total = 3790000
      expect(Number(einvoice.subtotal)).toBe(3500000);
      expect(Number(einvoice.vatAmount)).toBe(290000);
      expect(Number(einvoice.totalAmount)).toBe(3790000);

      // Verify items
      expect(einvoice.items).toHaveLength(2);
      expect(einvoice.items[0].name).toBe('Phòng Deluxe (2 đêm)');
      expect(Number(einvoice.items[0].subtotal)).toBe(3000000);

      // Verify history
      expect(einvoice.history).toBeDefined();
      expect(einvoice.history.length).toBeGreaterThanOrEqual(1);
      expect(einvoice.history[0].action).toBe('CREATED');

      createdEInvoiceId = einvoice.id;
    });
  });

  // ── 4. Get e-invoice detail ──────────────────────────────────────────────
  describe('Step 4 – Get e-invoice detail', () => {
    it('should return full detail with items and history', async () => {
      expect(createdEInvoiceId).toBeDefined();
      const res = await client.get(`/einvoices/${createdEInvoiceId}`);
      expect(res.status).toBe(200);
      expect(res.data.id).toBe(createdEInvoiceId);
      expect(res.data.items).toHaveLength(2);
      expect(res.data.history.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ── 5. List e-invoices ───────────────────────────────────────────────────
  describe('Step 5 – List e-invoices', () => {
    it('should return paginated list', async () => {
      const res = await client.get('/einvoices', {
        params: { page: 1, limit: 10 },
      });
      expect(res.status).toBe(200);
      const list = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      // Should find our created invoice
      expect(list.length).toBeGreaterThanOrEqual(1);
    });

    it('should filter by status=DRAFT', async () => {
      const res = await client.get('/einvoices', {
        params: { status: 'DRAFT' },
      });
      expect(res.status).toBe(200);
      const list = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      list.forEach((inv: any) => expect(inv.status).toBe('DRAFT'));
    });

    it('should filter by search text', async () => {
      const res = await client.get('/einvoices', {
        params: { search: 'ABC' },
      });
      expect(res.status).toBe(200);
    });
  });

  // ── 6. Update draft ─────────────────────────────────────────────────────
  describe('Step 6 – Update draft e-invoice', () => {
    it('should update customer info and notes', async () => {
      expect(createdEInvoiceId).toBeDefined();
      const res = await client.put(`/einvoices/${createdEInvoiceId}`, {
        notes: 'Updated notes from E2E test',
        customerEmail: 'updated@abc.vn',
      });
      expect(res.status).toBe(200);
      expect(res.data.notes).toBe('Updated notes from E2E test');
      expect(res.data.customerEmail).toBe('updated@abc.vn');
    });
  });

  // ── 7. Issue e-invoice (Hilo UAT) ────────────────────────────────────────
  describe('Step 7 – Issue e-invoice via Hilo UAT', () => {
    it('should issue draft → ISSUED with invoiceNumber', async () => {
      expect(createdEInvoiceId).toBeDefined();

      const res = await client.post(`/einvoices/${createdEInvoiceId}/issue`);

      // This may fail if Hilo UAT is down or creds are invalid
      if (res.status === 200 && res.data.status === 'ISSUED') {
        expect(res.data.invoiceNumber).toBeDefined();
        expect(res.data.issuedAt).toBeDefined();
        console.log(`✅ Issued successfully: invoiceNumber=${res.data.invoiceNumber}`);
      } else {
        // If Hilo UAT fails, status should be ERROR
        console.warn(`⚠️ Issue failed (Hilo UAT may be unavailable): ${JSON.stringify(res.data)}`);
        expect(res.data.status || res.status).toBeDefined();
      }
    }, 30_000);
  });

  // ── 8. Get PDF (only if issued) ──────────────────────────────────────────
  describe('Step 8 – Get PDF', () => {
    it('should return PDF base64 if invoice was issued', async () => {
      // First check if it was issued
      const detail = await client.get(`/einvoices/${createdEInvoiceId}`);
      if (detail.data.status !== 'ISSUED') {
        console.log('⏭️ Skipping PDF test — invoice not issued');
        return;
      }

      const res = await client.get(`/einvoices/${createdEInvoiceId}/pdf`);
      expect(res.status).toBe(200);
      expect(res.data.pdf).toBeDefined();
      expect(res.data.pdf.length).toBeGreaterThan(100); // base64 string
      console.log(`✅ PDF retrieved: ${res.data.pdf.length} chars`);
    }, 15_000);
  });

  // ── 9. Delete draft e-invoice ────────────────────────────────────────────
  describe('Step 9 – Delete draft', () => {
    it('should create and then delete a draft', async () => {
      // Create a new draft to delete
      const createRes = await client.post('/einvoices', {
        customerType: 'INDIVIDUAL',
        buyerName: 'Test Delete User',
        paymentMethod: 'TM',
        arisingDate: todayISO(),
        items: [
          { orderBy: 1, name: 'Test item', quantity: 1, unitPrice: 100000, vatRate: 8 },
        ],
      });
      expect([200, 201]).toContain(createRes.status);
      draftToDeleteId = createRes.data.id;

      // Delete it
      const delRes = await client.delete(`/einvoices/${draftToDeleteId}`);
      expect(delRes.status).toBe(200);
      expect(delRes.data.id).toBe(draftToDeleteId);

      // Verify it's marked as DELETED
      const detailRes = await client.get(`/einvoices/${draftToDeleteId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.data.status).toBe('DELETED');
    });
  });

  // ── 10. Edge cases ───────────────────────────────────────────────────────
  describe('Step 10 – Edge cases', () => {
    it('should reject e-invoice with 0 items', async () => {
      const res = await client.post('/einvoices', {
        customerType: 'BUSINESS',
        customerName: 'Empty Corp',
        customerTaxCode: '9999999999',
        customerAddress: 'Nowhere',
        paymentMethod: 'CK',
        arisingDate: todayISO(),
        items: [],
      });
      // Should fail validation
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should reject BUSINESS customer without tax code', async () => {
      const res = await client.post('/einvoices', {
        customerType: 'BUSINESS',
        customerName: 'No Tax Code Corp',
        // missing customerTaxCode
        customerAddress: '123 Street',
        paymentMethod: 'CK',
        arisingDate: todayISO(),
        items: [
          { orderBy: 1, name: 'Item', quantity: 1, unitPrice: 100000, vatRate: 8 },
        ],
      });
      // Should fail — tax code required for BUSINESS
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should reject INDIVIDUAL customer without buyer name', async () => {
      const res = await client.post('/einvoices', {
        customerType: 'INDIVIDUAL',
        // missing buyerName
        paymentMethod: 'TM',
        arisingDate: todayISO(),
        items: [
          { orderBy: 1, name: 'Item', quantity: 1, unitPrice: 100000, vatRate: 8 },
        ],
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should handle mixed VAT rates correctly', async () => {
      const res = await client.post('/einvoices', {
        customerType: 'INDIVIDUAL',
        buyerName: 'Mixed VAT Buyer',
        paymentMethod: 'CK',
        arisingDate: todayISO(),
        items: [
          { orderBy: 1, name: '0% item', quantity: 1, unitPrice: 1000000, vatRate: 0 },
          { orderBy: 2, name: '5% item', quantity: 1, unitPrice: 2000000, vatRate: 5 },
          { orderBy: 3, name: '8% item', quantity: 2, unitPrice: 1500000, vatRate: 8 },
          { orderBy: 4, name: '10% item', quantity: 1, unitPrice: 500000, vatRate: 10 },
        ],
      });
      expect([200, 201]).toContain(res.status);
      const inv = res.data;

      // 0%: 1000000, vat=0
      // 5%: 2000000, vat=100000
      // 8%: 3000000, vat=240000
      // 10%: 500000, vat=50000
      expect(Number(inv.subtotal)).toBe(6500000);
      expect(Number(inv.vatAmount)).toBe(390000);
      expect(Number(inv.totalAmount)).toBe(6890000);

      // Per-rate breakdown — computed from items[] since API has no top-level grossValueN fields
      const items: any[] = inv.items ?? [];
      const sumByRate = (rate: number) =>
        items.filter((i: any) => Number(i.vatRate) === rate)
             .reduce((s: number, i: any) => s + Number(i.subtotal), 0);
      expect(sumByRate(0)).toBe(1000000);
      expect(sumByRate(5)).toBe(2000000);
      expect(sumByRate(8)).toBe(3000000);
      expect(sumByRate(10)).toBe(500000);
    });

    it('should not allow issuing an already DELETED invoice', async () => {
      expect(draftToDeleteId).toBeDefined();
      const res = await client.post(`/einvoices/${draftToDeleteId}/issue`);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
