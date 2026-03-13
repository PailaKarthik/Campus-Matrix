/**
 * Public Routes Tests
 * Tests for public API endpoints (no authentication required)
 */

const request = require('supertest');
const app = require('../src/app');

const describeIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIntegration('Public Routes', () => {
  let shareToken;
  let authToken;
  let blockId;
  let floorId;

  const testUser = {
    email: `publicuser${Date.now()}@example.com`,
    password: 'SecurePassword123',
    name: 'Public Test User',
  };

  const testProject = {
    title: 'Public Test Campus',
    description: 'Campus for public testing',
    canvas_width: 1000,
    canvas_height: 800,
    top_left_lat: 40.7128,
    top_left_lng: -74.0060,
    bottom_right_lat: 40.7580,
    bottom_right_lng: -73.9352,
  };

  beforeAll(async () => {
    // Register and login
    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    authToken = loginResponse.body.data.token;

    // Create a project
    const projectResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${authToken}`)
      .send(testProject);

    const projectId = projectResponse.body.data.id;

    // Generate share token
    const tokenResponse = await request(app)
      .post(`/api/projects/${projectId}/publish`)
      .set('Authorization', `Bearer ${authToken}`);

    shareToken = tokenResponse.body.data.token;

    // Create a block
    const blockResponse = await request(app)
      .post('/api/blocks')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        project_id: projectId,
        name: 'Test Block',
        position: { x: 0, y: 0 },
        dimensions: { width: 100, height: 80 },
      });

    blockId = blockResponse.body.data.id;

    // Create a floor
    const floorResponse = await request(app)
      .post('/api/floors')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        block_id: blockId,
        floor_number: 0,
        position: { x: 0, y: 0 },
        dimensions: { width: 100, height: 80 },
      });

    floorId = floorResponse.body.data.id;
  });

  describe('GET /api/public/health', () => {
    test('should return health check without authentication', async () => {
      const response = await request(app)
        .get('/api/public/health')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status', 'operational');
    });

    test('should include timestamp in health check', async () => {
      const response = await request(app)
        .get('/api/public/health');

      expect(response.body.data).toHaveProperty('timestamp');
      expect(new Date(response.body.data.timestamp)).not.toBeNaN();
    });
  });

  describe('GET /api/public/info', () => {
    test('should return server info without authentication', async () => {
      const response = await request(app)
        .get('/api/public/info')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('name');
      expect(response.body.data).toHaveProperty('version');
    });

    test('should include environment in server info', async () => {
      const response = await request(app)
        .get('/api/public/info');

      expect(response.body.data).toHaveProperty('environment');
    });
  });

  describe('GET /api/public/stats', () => {
    test('should return server statistics without authentication', async () => {
      const response = await request(app)
        .get('/api/public/stats')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('memory');
      expect(response.body.data).toHaveProperty('uptime');
    });

    test('should include timestamp in stats', async () => {
      const response = await request(app)
        .get('/api/public/stats');

      expect(response.body.data).toHaveProperty('timestamp');
    });
  });

  describe('GET /api/public/:token', () => {
    test('should retrieve full project via share token', async () => {
      const response = await request(app)
        .get(`/api/public/${shareToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('title');
      expect(response.body.data).toHaveProperty('blocks');
      expect(Array.isArray(response.body.data.blocks)).toBe(true);
    });

    test('should return hierarchical structure (project>blocks>floors>rooms)', async () => {
      const response = await request(app)
        .get(`/api/public/${shareToken}`);

      const project = response.body.data;
      expect(project).toHaveProperty('blocks');

      if (project.blocks.length > 0) {
        const block = project.blocks[0];
        expect(block).toHaveProperty('floors');
        expect(Array.isArray(block.floors)).toBe(true);
      }
    });

    test('should include coordinates in response', async () => {
      const response = await request(app)
        .get(`/api/public/${shareToken}`);

      const project = response.body.data;
      expect(project).toHaveProperty('bounds');
      expect(project.bounds).toHaveProperty('min_lat');
      expect(project.bounds).toHaveProperty('max_lat');
      expect(project.bounds).toHaveProperty('min_lng');
      expect(project.bounds).toHaveProperty('max_lng');
    });

    test('should return 400 for missing token', async () => {
      const response = await request(app)
        .get('/api/public/')
        .expect('Content-Type', /json/);

      expect(response.status).toBeGreaterThanOrEqual(400);
    });

    test('should return 404 for invalid token', async () => {
      const response = await request(app)
        .get('/api/public/invalid-token-12345')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('should return standardized JSON format', async () => {
      const response = await request(app)
        .get(`/api/public/${shareToken}`);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('GET /api/public/block/:blockId', () => {
    test('should retrieve block with all floors and rooms', async () => {
      const response = await request(app)
        .get(`/api/public/block/${blockId}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', blockId);
      expect(response.body.data).toHaveProperty('name');
      expect(response.body.data).toHaveProperty('floors');
      expect(Array.isArray(response.body.data.floors)).toBe(true);
    });

    test('should include parent project information', async () => {
      const response = await request(app)
        .get(`/api/public/block/${blockId}`);

      expect(response.body.data).toHaveProperty('project_title');
    });

    test('should include block position and dimensions', async () => {
      const response = await request(app)
        .get(`/api/public/block/${blockId}`);

      const block = response.body.data;
      expect(block).toHaveProperty('position');
      expect(block).toHaveProperty('dimensions');
    });

    test('should return 400 for invalid block ID format', async () => {
      const response = await request(app)
        .get('/api/public/block/invalid-id')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent block', async () => {
      const response = await request(app)
        .get('/api/public/block/99999')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/public/floor/:floorId', () => {
    test('should retrieve floor with all rooms', async () => {
      const response = await request(app)
        .get(`/api/public/floor/${floorId}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id', floorId);
      expect(response.body.data).toHaveProperty('floor_number');
      expect(response.body.data).toHaveProperty('rooms');
      expect(Array.isArray(response.body.data.rooms)).toBe(true);
    });

    test('should include parent context (block and project)', async () => {
      const response = await request(app)
        .get(`/api/public/floor/${floorId}`);

      const floor = response.body.data;
      expect(floor).toHaveProperty('block_name');
      expect(floor).toHaveProperty('project_title');
      expect(floor).toHaveProperty('project_id');
    });

    test('should include floor position and dimensions', async () => {
      const response = await request(app)
        .get(`/api/public/floor/${floorId}`);

      const floor = response.body.data;
      expect(floor).toHaveProperty('position');
      expect(floor).toHaveProperty('dimensions');
    });

    test('should return 400 for invalid floor ID format', async () => {
      const response = await request(app)
        .get('/api/public/floor/invalid-id')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent floor', async () => {
      const response = await request(app)
        .get('/api/public/floor/99999')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('should include room coordinates and metadata', async () => {
      const response = await request(app)
        .get(`/api/public/floor/${floorId}`);

      if (response.body.data.rooms.length > 0) {
        const room = response.body.data.rooms[0];
        expect(room).toHaveProperty('name');
        expect(room).toHaveProperty('room_type');
        expect(room).toHaveProperty('coordinates');
      }
    });
  });

  describe('Public Endpoints - No Authentication Required', () => {
    test('/api/public/health does not require token', async () => {
      const response = await request(app)
        .get('/api/public/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('/api/public/info does not require token', async () => {
      const response = await request(app)
        .get('/api/public/info');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('/api/public/:token does not require Authorization header', async () => {
      const response = await request(app)
        .get(`/api/public/${shareToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('/api/public/block/:id does not require Authorization header', async () => {
      const response = await request(app)
        .get(`/api/public/block/${blockId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('/api/public/floor/:id does not require Authorization header', async () => {
      const response = await request(app)
        .get(`/api/public/floor/${floorId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Public Endpoints - Read-Only', () => {
    test('public endpoints only support GET requests', async () => {
      // POST should fail or be not allowed
      const response = await request(app)
        .post(`/api/public/${shareToken}`);

      expect([404, 405]).toContain(response.status);
    });

    test('cannot modify data via public endpoint', async () => {
      // Try PUT request
      const response = await request(app)
        .put(`/api/public/block/${blockId}`)
        .send({ name: 'Modified' });

      expect([404, 405]).toContain(response.status);
    });

    test('cannot delete via public endpoint', async () => {
      // Try DELETE request
      const response = await request(app)
        .delete(`/api/public/block/${blockId}`);

      expect([404, 405]).toContain(response.status);
    });
  });

  describe('Error Handling', () => {
    test('should return standardized error format', async () => {
      const response = await request(app)
        .get('/api/public/invalid-route-12345');

      if (response.status === 404) {
        expect(response.body).toHaveProperty('success');
        expect(response.body).toHaveProperty('message');
      }
    });

    test('should handle missing route gracefully', async () => {
      const response = await request(app)
        .get('/api/public/nonexistent');

      expect([400, 404]).toContain(response.status);
    });
  });
});
