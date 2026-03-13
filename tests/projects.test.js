/**
 * Project Routes Tests
 * Tests for project CRUD operations and authentication
 */

const request = require('supertest');
const app = require('../src/app');

const describeIntegration = process.env.RUN_INTEGRATION_TESTS === 'true' ? describe : describe.skip;

describeIntegration('Project Routes', () => {
  let authToken;
  let projectId;
  let userId;

  const testUser = {
    email: `projectuser${Date.now()}@example.com`,
    password: 'SecurePassword123',
    name: 'Project Test User',
  };

  const testProject = {
    title: 'Test Campus',
    description: 'A test campus project',
    canvas_width: 1000,
    canvas_height: 800,
    top_left_lat: 40.7128,
    top_left_lng: -74.0060,
    bottom_right_lat: 40.7580,
    bottom_right_lng: -73.9352,
  };

  beforeAll(async () => {
    // Register user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    userId = registerResponse.body.data.id;

    // Login to get token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    authToken = loginResponse.body.data.token;
  });

  describe('POST /api/projects', () => {
    test('should create a new project with valid data and authentication', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testProject)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBeDefined();
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('title', testProject.title);
      expect(response.body.data).toHaveProperty('owner_id', userId);

      // Store project ID for later tests
      projectId = response.body.data.id;
    });

    test('should return 400 for missing title', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'No title',
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Incomplete Project',
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return 401 without authentication token', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send(testProject)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('token');
    });

    test('should return 401 with invalid token', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', 'Bearer invalid.token')
        .send(testProject)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should validate canvas dimensions', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          ...testProject,
          canvas_width: -100,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should return standardized JSON response', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testProject);

      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('message');
      expect(typeof response.body.success).toBe('boolean');
      expect(typeof response.body.message).toBe('string');
    });
  });

  describe('GET /api/projects', () => {
    test('should list all projects for authenticated user', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    });

    test('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/projects')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', 'Bearer invalid')
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should only return projects owned by user', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${authToken}`);

      response.body.data.forEach((project) => {
        expect(project.owner_id).toBe(userId);
      });
    });

    test('should return projects with all required fields', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${authToken}`);

      if (response.body.data.length > 0) {
        const project = response.body.data[0];
        expect(project).toHaveProperty('id');
        expect(project).toHaveProperty('title');
        expect(project).toHaveProperty('owner_id');
        expect(project).toHaveProperty('created_at');
      }
    });
  });

  describe('GET /api/projects/:id', () => {
    test('should get project by ID with authentication', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('id', projectId);
      expect(response.body.data.title).toBe(testProject.title);
    });

    test('should return 401 without authentication', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent project', async () => {
      const response = await request(app)
        .get('/api/projects/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for invalid project ID format', async () => {
      const response = await request(app)
        .get('/api/projects/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should verify ownership before returning project', async () => {
      // Create another user
      const otherUser = {
        email: 'other@example.com',
        password: 'OtherPassword123',
        name: 'Other User',
      };

      await request(app)
        .post('/api/auth/register')
        .send(otherUser);

      const otherLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: otherUser.email,
          password: otherUser.password,
        });

      const otherToken = otherLogin.body.data.token;

      // Try to access project with other user's token
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/projects/:id/bounds', () => {
    test('should update project bounds with valid data', async () => {
      const newBounds = {
        top_left_lat: 40.7100,
        top_left_lng: -74.0100,
        bottom_right_lat: 40.7600,
        bottom_right_lng: -73.9400,
      };

      const response = await request(app)
        .put(`/api/projects/${projectId}/bounds`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(newBounds)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.bounds).toEqual(expect.objectContaining(newBounds));
    });

    test('should return 401 without authentication', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}/bounds`)
        .send({
          top_left_lat: 40.7100,
          top_left_lng: -74.0100,
          bottom_right_lat: 40.7600,
          bottom_right_lng: -73.9400,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should return 400 for invalid coordinates', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}/bounds`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          top_left_lat: 999,
          top_left_lng: 999,
        })
        .expect('Content-Type', /json/);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/projects/:id/publish', () => {
    test('should generate public share link', async () => {
      const response = await request(app)
        .post(`/api/projects/${projectId}/publish`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('public_url');
    });

    test('should return 401 without authentication', async () => {
      const response = await request(app)
        .post(`/api/projects/${projectId}/publish`)
        .expect('Content-Type', /json/);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should generate unique tokens for each publish', async () => {
      const response1 = await request(app)
        .post(`/api/projects/${projectId}/publish`)
        .set('Authorization', `Bearer ${authToken}`);

      const response2 = await request(app)
        .post(`/api/projects/${projectId}/publish`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response1.body.data.token).not.toBe(response2.body.data.token);
    });
  });

  describe('Error Handling', () => {
    test('should return standardized error format on validation error', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
      expect(typeof response.body.message).toBe('string');
    });

    test('should handle missing Authorization header', async () => {
      const response = await request(app)
        .get('/api/projects');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('success', false);
    });

    test('should handle malformed JSON in request body', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('{ invalid json }');

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});
