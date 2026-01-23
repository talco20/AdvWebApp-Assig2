import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../utils/db';
import User from '../models/userModel';
import Post from '../models/postModel';
import Comment from '../models/commentModel';

describe('App', () => {
  beforeAll(async () => {
    await connectDB();
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });
  describe('Root Endpoint', () => {
    it('should respond with welcome message on root path', async () => {
      let response = await request(app).get('/');

      expect(response.status).toBe(200);
      expect(response.text).toContain('Assignment 2');
      expect(response.text).toContain('REST API with TypeScript, JWT, and Swagger');
    });
  });

  describe('API Routes', () => {
    it('should have auth routes mounted', async () => {
      let response = await request(app).post('/auth/login').send({});

      // Should reach the auth route (even if it fails validation)
      expect(response.status).not.toBe(404);
    });

    it('should have users routes mounted', async () => {
      let response = await request(app).get('/users');

      // Should reach the users route
      expect(response.status).not.toBe(404);
    });

    it('should have posts routes mounted', async () => {
      let response = await request(app).get('/posts');

      // Should reach the posts route
      expect(response.status).not.toBe(404);
    });

    it('should have comments routes mounted', async () => {
      let response = await request(app).get('/comments');

      // Should reach the comments route
      expect(response.status).not.toBe(404);
    });

    it('should return 404 for non-existent routes', async () => {
      let response = await request(app).get('/non-existent-route');

      expect(response.status).toBe(404);
    });
  });

  describe('Swagger Documentation', () => {
    it('should serve swagger documentation', async () => {
      let response = await request(app).get('/api-docs/');

      expect(response.status).toBe(200);
      expect(response.text).toContain('swagger');
    });
  });
});

