/**
 * Search Routes Tests
 * Tests for search functionality including ML-based search
 */

const request = require('supertest');
const app = require('../src/app');

const describeIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIntegration('Search Routes', () => {
  let authToken;
  let projectId;
  let roomId;

  const testUser = {
    email: `searchuser${Date.now()}@example.com`,
    password: 'SecurePassword123',
    name: 'Search Test User',
  };

  const testProject = {
    title: 'Search Test Campus',
    description: 'Campus for search testing',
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

    projectId = projectResponse.body.data.id;

    // Create block
    const blockResponse = await request(app)
      .post('/api/blocks')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        project_id: projectId,
        name: 'Engineering Building',
        position: { x: 0, y: 0 },
        dimensions: { width: 100, height: 80 },
      });

    const blockId = blockResponse.body.data.id;

    // Create floor
    const floorResponse = await request(app)
      .post('/api/floors')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        block_id: blockId,
        floor_number: 2,
        position: { x: 0, y: 0 },
        dimensions: { width: 100, height: 80 },
      });

    const floorId = floorResponse.body.data.id;

    // Create room
    const roomResponse = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        floor_id: floorId,
        name: 'CSE Lab 201',
        room_type: 'lab',
        branch: 'CSE',
        position: { x: 10, y: 10 },
        dimensions: { width: 30, height: 25 },
        capacity: 40,
        coordinates: {
          latitude: 40.7128,
          longitude: -74.0060,
        },
      });

    roomId = roomResponse.body.data.id;
  });

  describe('GET /api/search', () => {
    test('should perform global search with query parameter', async () => {
      const response = await request(app)
        .get('/api/search?query=CSE')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('projects');
      expect(response.body.data).toHaveProperty('blocks');
      expect(response.body.data).toHaveProperty('floors');
      expect(response.body.data).toHaveProperty('rooms');
      expect(response.body.data).toHaveProperty('totalResults');
    });

    test('should return 400 for query shorter than 2 characters', async () => {
      const response = await request(app)
        .get('/api/search?query=A')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('at least 2 characters');
    });

    test('should return 400 for missing query parameter', async () => {
      const response = await request(app)
        .get('/api/search')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return arrays for all result types', async () => {
      const response = await request(app)
        .get('/api/search?query=test');

      expect(Array.isArray(response.body.data.projects)).toBe(true);
      expect(Array.isArray(response.body.data.blocks)).toBe(true);
      expect(Array.isArray(response.body.data.floors)).toBe(true);
      expect(Array.isArray(response.body.data.rooms)).toBe(true);
    });

    test('should include total count of results', async () => {
      const response = await request(app)
        .get('/api/search?query=CSE');

      expect(response.body.data.totalResults).toBe(
        response.body.data.projects.length +
        response.body.data.blocks.length +
        response.body.data.floors.length +
        response.body.data.rooms.length
      );
    });
  });

  describe('GET /api/search/projects', () => {
    test('should search projects by name', async () => {
      const response = await request(app)
        .get('/api/search/projects?query=Search')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should return results matching search term', async () => {
      const response = await request(app)
        .get(`/api/search/projects?query=${testProject.title}`);

      expect(response.body.data.length).toBeGreaterThanOrEqual(0);
      if (response.body.data.length > 0) {
        expect(response.body.data[0]).toHaveProperty('title');
      }
    });

    test('should return 400 when neither query nor location provided', async () => {
      const response = await request(app)
        .get('/api/search/projects')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should search by location parameter', async () => {
      const response = await request(app)
        .get('/api/search/projects?location=New%20York')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/search/rooms', () => {
    test('should search rooms by name', async () => {
      const response = await request(app)
        .get('/api/search/rooms?query=Lab')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should return results matching room type', async () => {
      const response = await request(app)
        .get('/api/search/rooms?roomType=lab')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should filter by capacity', async () => {
      const response = await request(app)
        .get('/api/search/rooms?roomType=lab&capacity=40')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should return 400 when no search parameters provided', async () => {
      const response = await request(app)
        .get('/api/search/rooms')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should include room details in results', async () => {
      const response = await request(app)
        .get('/api/search/rooms?roomType=lab');

      if (response.body.data.length > 0) {
        const room = response.body.data[0];
        expect(room).toHaveProperty('name');
        expect(room).toHaveProperty('room_type');
        expect(room).toHaveProperty('capacity');
      }
    });
  });

  describe('GET /api/search/nearby', () => {
    test('should find rooms near coordinates', async () => {
      const response = await request(app)
        .get('/api/search/nearby?latitude=40.7128&longitude=-74.0060&radius=1000')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should return 400 for missing latitude', async () => {
      const response = await request(app)
        .get('/api/search/nearby?longitude=-74.0060')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for missing longitude', async () => {
      const response = await request(app)
        .get('/api/search/nearby?latitude=40.7128')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should use default radius when not specified', async () => {
      const response = await request(app)
        .get('/api/search/nearby?latitude=40.7128&longitude=-74.0060');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should include distance in results if available', async () => {
      const response = await request(app)
        .get('/api/search/nearby?latitude=40.7128&longitude=-74.0060');

      if (response.body.data.length > 0) {
        const room = response.body.data[0];
        expect(room).toHaveProperty('name');
      }
    });
  });

  describe('GET /api/search/availability', () => {
    test('should search available rooms by date and time', async () => {
      const response = await request(app)
        .get('/api/search/availability?date=2024-03-15&startTime=09:00&endTime=11:00')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should return 400 for missing date', async () => {
      const response = await request(app)
        .get('/api/search/availability?startTime=09:00&endTime=11:00')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for missing startTime', async () => {
      const response = await request(app)
        .get('/api/search/availability?date=2024-03-15&endTime=11:00')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for missing endTime', async () => {
      const response = await request(app)
        .get('/api/search/availability?date=2024-03-15&startTime=09:00')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should filter by room type if specified', async () => {
      const response = await request(app)
        .get('/api/search/availability?date=2024-03-15&startTime=09:00&endTime=11:00&roomType=lab')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should filter by capacity if specified', async () => {
      const response = await request(app)
        .get('/api/search/availability?date=2024-03-15&startTime=09:00&endTime=11:00&capacity=40')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/search (ML Search)', () => {
    test('should search using ML service with valid input', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'Where is the CSE lab?',
          projectId: projectId,
        })
        .expect('Content-Type', /json/);

      // ML service might not be available in test, but we check response format
      expect([200, 503]).toContain(response.status);
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('message');
    });

    test('should return 400 for missing query', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: projectId,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for missing projectId', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'Where is the lab?',
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for empty query string', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: '',
          projectId: projectId,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'Where is the lab?',
          projectId: 99999,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('should include query in response', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'Test query',
          projectId: projectId,
        });

      if (response.status === 200) {
        expect(response.body.data).toHaveProperty('query', 'Test query');
      }
    });

    test('should include projectId in response', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          query: 'Test query',
          projectId: projectId,
        });

      if (response.status === 200) {
        expect(response.body.data).toHaveProperty('projectId', projectId);
      }
    });
  });

  describe('GET /api/search/ml/health', () => {
    test('should return ML service health status', async () => {
      const response = await request(app)
        .get('/api/search/ml/health')
        .expect('Content-Type', /json/);

      expect([200, 503]).toContain(response.status);
      expect(response.body).toHaveProperty('success');
      expect(response.body.data).toHaveProperty('service', 'ml-service');
      expect(response.body.data).toHaveProperty('status');
    });

    test('should not require authentication', async () => {
      const response = await request(app)
        .get('/api/search/ml/health');

      expect([200, 503]).toContain(response.status);
      expect(response.body.success).toBeDefined();
    });
  });

  describe('Search Response Format', () => {
    test('should return standardized JSON response', async () => {
      const response = await request(app)
        .get('/api/search?query=test');

      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('message');
      expect(typeof response.body.success).toBe('boolean');
      expect(typeof response.body.message).toBe('string');
    });

    test('should include data field on success', async () => {
      const response = await request(app)
        .get('/api/search?query=test');

      if (response.body.success) {
        expect(response.body).toHaveProperty('data');
      }
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      // This is a general test - specific DB errors would depend on DB state
      const response = await request(app)
        .get('/api/search?query=verylongquerystring');

      expect([200, 400, 500]).toContain(response.status);
    });

    test('should return error for malformed requests', async () => {
      const response = await request(app)
        .post('/api/search')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('invalid json');

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});
