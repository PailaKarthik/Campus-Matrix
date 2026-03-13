const request = require('supertest');
const app = require('./app');

describe('Health Check Endpoint', () => {
  test('GET /health should return 200', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);

    expect(response.body).toHaveProperty('status');
    expect(response.body.status).toBe('Server is running');
  });

  test('GET /health should return valid JSON', async () => {
    const response = await request(app).get('/health');

    expect(response.type).toMatch(/json/);
  });
});

describe('404 Endpoint', () => {
  test('GET /non-existent-route should return 404', async () => {
    const response = await request(app)
      .get('/non-existent-route')
      .expect(404);

    expect(response.body).toHaveProperty('success');
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Route not found');
  });
});

describe('Public API Endpoints', () => {
  test('GET /api/public/health should return 200', async () => {
    const response = await request(app)
      .get('/api/public/health')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('status');
  });

  test('GET /api/public/info should return server info', async () => {
    const response = await request(app)
      .get('/api/public/info')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('name');
  });
});
