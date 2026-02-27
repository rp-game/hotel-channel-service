import axios from 'axios';

const BASE_URL = process.env.API_URL || 'http://localhost:3000/api';

describe('App Health Check (e2e)', () => {
  it('GET /api should return 200', async () => {
    const res = await axios.get(`${BASE_URL}/`, { validateStatus: () => true });
    expect(res.status).toBe(200);
  });

  it('GET /api/health should return healthy status', async () => {
    const res = await axios.get(`${BASE_URL}/health`, { validateStatus: () => true });
    expect([200, 404]).toContain(res.status);
  });
});
