import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../utils/db';
import User from '../models/userModel';
import jwt from 'jsonwebtoken';

describe('Authentication Tests', () => {
  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  describe('POST /auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user).toHaveProperty('username', 'testuser');
      expect(response.body.user).toHaveProperty('email', 'test@example.com');
    });

    it('should not register user with existing email', async () => {
      await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });

      const response = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser2',
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should not register user with missing fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser'
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should not login with invalid password', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
    });

    it('should not login with non-existent email', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });

      const refreshToken = registerResponse.body.refreshToken;

      const response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should not refresh with invalid token', async () => {
      const response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'invalid-token' });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('should logout successfully with valid refresh token', async () => {
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123'
        });

      const refreshToken = registerResponse.body.refreshToken;

      const response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logout successful');
    });

    it('should not logout without refresh token', async () => {
      let response = await request(app)
        .post('/auth/logout')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Refresh token is required');
    });

    it('should not logout with invalid refresh token', async () => {
      let response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken: 'invalid-token' });

      expect(response.status).toBe(401);
    });
  });

  describe('JWT Token Errors', () => {
    it('should reject expired access token', async () => {
      let expiredToken: string = jwt.sign(
        { _id: 'testid', email: 'test@example.com', username: 'test' },
        process.env.JWT_ACCESS_SECRET || 'your-access-secret-key-change-in-production',
        { expiresIn: '0s' }
      );

      await new Promise(resolve => setTimeout(resolve, 100));

      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Token expired');
    });

    it('should reject malformed JWT token', async () => {
      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', 'Bearer invalid-malformed-token');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid token');
    });

    it('should reject request without Bearer prefix', async () => {
      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', 'some-token');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('No token provided');
    });

    it('should reject expired refresh token', async () => {
      let expiredRefreshToken: string = jwt.sign(
        { _id: 'testid', email: 'test@example.com', username: 'test' },
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production',
        { expiresIn: '0s' }
      );

      await new Promise(resolve => setTimeout(resolve, 100));

      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: expiredRefreshToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Refresh token expired');
    });

    it('should reject invalid refresh token format in refresh endpoint', async () => {
      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'invalid-token-format' });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid refresh token');
    });

    it('should reject missing refresh token in refresh endpoint', async () => {
      let response = await request(app)
        .post('/auth/refresh')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Refresh token is required');
    });
  });

  describe('Registration Validation', () => {
    it('should reject registration with missing username', async () => {
      let response = await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username, email, and password are required');
    });

    it('should reject registration with missing email', async () => {
      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username, email, and password are required');
    });

    it('should reject registration with missing password', async () => {
      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username, email, and password are required');
    });

    it('should reject registration with all fields missing', async () => {
      let response = await request(app)
        .post('/auth/register')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Username, email, and password are required');
    });
  });

  describe('Login Validation', () => {
    it('should reject login with missing email', async () => {
      let response = await request(app)
        .post('/auth/login')
        .send({
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email and password are required');
    });

    it('should reject login with missing password', async () => {
      let response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email and password are required');
    });

    it('should reject login with both fields missing', async () => {
      let response = await request(app)
        .post('/auth/login')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email and password are required');
    });
  });

  describe('500 Error Handling', () => {
    it('should handle database errors during registration', async () => {
      // Mock User.findOne to throw an error
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(new Error('Database error'));

      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'erroruser',
          email: 'error@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');

      // Restore original function
      User.findOne = originalFindOne;
    });

    it('should handle database errors during login', async () => {
      // Mock User.findOne to throw an error
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(new Error('Database error'));

      let response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');

      // Restore original function
      User.findOne = originalFindOne;
    });

    it('should handle non-Error exceptions in refresh', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockRejectedValueOnce('String error');

      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'sometoken' });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');

      User.findById = originalFindById;
    });

    it('should handle non-Error exceptions in logout', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockRejectedValueOnce('String error');

      let response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken: 'sometoken' });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');

      User.findById = originalFindById;
    });

    it('should handle refresh token not in user list', async () => {
      // Create a user and get tokens
      let registerResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'refreshtest2',
          email: 'refreshtest2@example.com',
          password: 'password123'
        });

      let validRefreshToken = registerResponse.body.refreshToken;

      // Manually remove the refresh token from user
      let User = require('../models/userModel').default;
      let user = await User.findOne({ email: 'refreshtest2@example.com' });
      user.refreshTokens = [];
      await user.save();

      // Try to refresh with the token that's no longer in the list
      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: validRefreshToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid refresh token');
    });

    it('should handle expired refresh token in logout', async () => {
      let jwt = require('jsonwebtoken');
      let config = require('../config').default;
      
      let expiredRefreshToken = jwt.sign(
        { _id: '123', email: 'test@example.com', username: 'test' },
        config.jwtRefreshSecret,
        { expiresIn: '-1s' }
      );

      let response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken: expiredRefreshToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Refresh token expired');
    });

    it('should handle expired refresh token in refresh endpoint', async () => {
      let jwt = require('jsonwebtoken');
      let config = require('../config').default;
      
      let expiredRefreshToken = jwt.sign(
        { _id: '123', email: 'test@example.com', username: 'test' },
        config.jwtRefreshSecret,
        { expiresIn: '-1s' }
      );

      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: expiredRefreshToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Refresh token expired');
    });

    it('should handle invalid JWT in logout', async () => {
      let jwt = require('jsonwebtoken');
      
      let invalidToken = jwt.sign(
        { _id: '123', email: 'test@example.com', username: 'test' },
        'wrong-secret',
        { expiresIn: '1h' }
      );

      let response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken: invalidToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid refresh token');
    });

    it('should handle invalid JWT in refresh endpoint', async () => {
      let jwt = require('jsonwebtoken');
      
      let invalidToken = jwt.sign(
        { _id: '123', email: 'test@example.com', username: 'test' },
        'wrong-secret',
        { expiresIn: '1h' }
      );

      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: invalidToken });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid refresh token');
    });

    it('should handle non-Error exception in refresh', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockRejectedValueOnce(123); // Non-Error

      let jwt = require('jsonwebtoken');
      let config = require('../config').default;
      let validToken = jwt.sign(
        { _id: '507f1f77bcf86cd799439011', email: 'test@example.com', username: 'test' },
        config.jwtRefreshSecret,
        { expiresIn: '1h' }
      );

      let response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: validToken });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findById = originalFindById;
    });

    it('should handle non-Error exception in logout', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockRejectedValueOnce('string error'); // Non-Error

      let jwt = require('jsonwebtoken');
      let config = require('../config').default;
      let validToken = jwt.sign(
        { _id: '507f1f77bcf86cd799439011', email: 'test@example.com', username: 'test' },
        config.jwtRefreshSecret,
        { expiresIn: '1h' }
      );

      let response = await request(app)
        .post('/auth/logout')
        .send({ refreshToken: validToken });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findById = originalFindById;
    });

    it('should handle Error instance in register', async () => {
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(new Error('Database connection failed'));

      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'errortest',
          email: 'errortest@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Database connection failed');

      User.findOne = originalFindOne;
    });

    it('should handle non-Error exception in register', async () => {
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(123); // Non-Error (number)

      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'errortest',
          email: 'errortest@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findOne = originalFindOne;
    });

    it('should handle Error instance in login', async () => {
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(new Error('Login database error'));

      let response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Login database error');

      User.findOne = originalFindOne;
    });

    it('should handle non-Error exception in login', async () => {
      let User = require('../models/userModel').default;
      let originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValueOnce(null); // Non-Error (null)

      let response = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findOne = originalFindOne;
    });

    it('should handle Error instance in refresh', async () => {
      let jwt = require('jsonwebtoken');
      let originalVerify = jwt.verify;
      jwt.verify = jest.fn().mockImplementationOnce(() => {
        throw new Error('Token verification failed');
      });

      let response = await request(app)
        .post('/auth/refresh')
        .send({
          refreshToken: 'some-token'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Token verification failed');

      jwt.verify = originalVerify;
    });

    it('should handle non-Error in refresh', async () => {
      let jwt = require('jsonwebtoken');
      let originalVerify = jwt.verify;
      jwt.verify = jest.fn().mockImplementationOnce(() => {
        throw 'String error';
      });

      let response = await request(app)
        .post('/auth/refresh')
        .send({
          refreshToken: 'some-token'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      jwt.verify = originalVerify;
    });

    it('should handle Error instance in logout', async () => {
      let jwt = require('jsonwebtoken');
      let originalVerify = jwt.verify;
      jwt.verify = jest.fn().mockImplementationOnce(() => {
        throw new Error('Logout verification failed');
      });

      let response = await request(app)
        .post('/auth/logout')
        .send({
          refreshToken: 'some-token'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Logout verification failed');

      jwt.verify = originalVerify;
    });

    it('should handle non-Error in logout', async () => {
      let jwt = require('jsonwebtoken');
      let originalVerify = jwt.verify;
      jwt.verify = jest.fn().mockImplementationOnce(() => {
        throw 'Non-Error logout';
      });

      let response = await request(app)
        .post('/auth/logout')
        .send({
          refreshToken: 'some-token'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      jwt.verify = originalVerify;
    });
  });
});

