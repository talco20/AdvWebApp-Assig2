import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../utils/db';
import User from '../models/userModel';

describe('User Tests', () => {
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    await connectDB();
    // Clean up before starting
    await User.deleteMany({});
    
    // Register and login a user for testing
    let registerResponse = await request(app)
      .post('/auth/register')
      .send({
        username: 'usertester',
        email: 'usertest@example.com',
        password: 'password123'
      });

    if (registerResponse.status === 201 && registerResponse.body.user) {
      accessToken = registerResponse.body.accessToken;
      userId = registerResponse.body.user._id;
    }
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  describe('GET /users', () => {
    it('should get all users', async () => {
      let response = await request(app).get('/users');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /users/profile', () => {
    it('should get current user profile', async () => {
      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('username', 'usertester');
      expect(response.body).toHaveProperty('email', 'usertest@example.com');
    });

    it('should not get profile without authentication', async () => {
      let response = await request(app).get('/users/profile');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /users/:id', () => {
    it('should get user by ID', async () => {
      let response = await request(app).get(`/users/${userId}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('_id', userId);
    });

    it('should return 404 for non-existent user', async () => {
      let response = await request(app).get('/users/507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /users/:id', () => {
    it('should update user', async () => {
      let response = await request(app)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          username: 'updateduser'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('username', 'updateduser');
    });

    it('should not update without authentication', async () => {
      let response = await request(app)
        .put(`/users/${userId}`)
        .send({
          username: 'updateduser2'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should not delete without authentication', async () => {
      let response = await request(app).delete(`/users/${userId}`);

      expect(response.status).toBe(401);
    });

    it('should delete user with authentication', async () => {
      let response = await request(app)
        .delete(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Edge Cases', () => {
    let edgeCaseUserId: string;
    let edgeCaseToken: string;

    beforeAll(async () => {
      // Create a new user for edge case tests
      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'edgecaseuser',
          email: 'edgecase@example.com',
          password: 'password123'
        });

      if (response.status === 201 && response.body.user) {
        edgeCaseUserId = response.body.user._id;
        edgeCaseToken = response.body.accessToken;
      }
    });

    it('should handle invalid user ID', async () => {
      let response = await request(app).get('/users/invalid-id');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Invalid user ID format');
    });

    it('should handle update with invalid email format', async () => {
      let response = await request(app)
        .put(`/users/${edgeCaseUserId}`)
        .set('Authorization', `Bearer ${edgeCaseToken}`)
        .send({
          email: 'invalid-email'
        });

      expect(response.status).toBe(400);
    });

    it('should handle password update', async () => {
      let response = await request(app)
        .put(`/users/${edgeCaseUserId}`)
        .set('Authorization', `Bearer ${edgeCaseToken}`)
        .send({
          password: 'newpassword123'
        });

      expect(response.status).toBe(200);
    });

    it('should handle non-existent user in getUserById', async () => {
      let response = await request(app).get('/users/507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('User not found');
    });

    it('should handle non-existent user in update', async () => {
      let response = await request(app)
        .put('/users/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${edgeCaseToken}`)
        .send({ username: 'newname' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('User not found');
    });

    it('should handle non-existent user in delete', async () => {
      let response = await request(app)
        .delete('/users/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${edgeCaseToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('User not found');
    });

    it('should handle invalid user ID in update', async () => {
      let response = await request(app)
        .put('/users/invalid-id')
        .set('Authorization', `Bearer ${edgeCaseToken}`)
        .send({ username: 'newname' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid user ID format');
    });

    it('should handle invalid user ID in delete', async () => {
      let response = await request(app)
        .delete('/users/invalid-id')
        .set('Authorization', `Bearer ${edgeCaseToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid user ID format');
    });

    it('should handle profile request without authentication', async () => {
      let response = await request(app).get('/users/profile');

      expect(response.status).toBe(401);
    });
  });

  describe('User Updates - Partial Fields', () => {
    let testUserId: string;
    let testToken: string;

    beforeAll(async () => {
      let response = await request(app)
        .post('/auth/register')
        .send({
          username: 'conduser',
          email: 'conduser@example.com',
          password: 'password123'
        });

      if (response.status === 201 && response.body.user) {
        testUserId = response.body.user._id;
        testToken = response.body.accessToken;
      }
    });

    it('should update only username', async () => {
      let response = await request(app)
        .put(`/users/${testUserId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          username: 'onlyusername'
        });

      expect(response.status).toBe(200);
      expect(response.body.username).toBe('onlyusername');
    });

    it('should update only email', async () => {
      let response = await request(app)
        .put(`/users/${testUserId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          email: 'onlyemail@example.com'
        });

      expect(response.status).toBe(200);
      expect(response.body.email).toBe('onlyemail@example.com');
    });

    it('should update username and email together', async () => {
      let response = await request(app)
        .put(`/users/${testUserId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          username: 'bothfields',
          email: 'both@example.com'
        });

      expect(response.status).toBe(200);
      expect(response.body.username).toBe('bothfields');
      expect(response.body.email).toBe('both@example.com');
    });

    it('should update all fields together', async () => {
      let response = await request(app)
        .put(`/users/${testUserId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          username: 'allfields',
          email: 'allfields@example.com',
          password: 'newpass123'
        });

      expect(response.status).toBe(200);
      expect(response.body.username).toBe('allfields');
      expect(response.body.email).toBe('allfields@example.com');
    });

    it('should handle update with no fields provided', async () => {
      let response = await request(app)
        .put(`/users/${testUserId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .send({});

      expect(response.status).toBe(200);
    });
  });

  describe('500 Error Handling', () => {
    it('should handle database errors in getAllUsers', async () => {
      let User = require('../models/userModel').default;
      let originalFind = User.find;
      User.find = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      });

      let response = await request(app).get('/users');

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');

      User.find = originalFind;
    });

    it('should handle database errors in getUserById', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      });

      let response = await request(app).get(`/users/507f1f77bcf86cd799439011`);

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');

      User.findById = originalFindById;
    });

    it('should handle user not found in getProfile', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockResolvedValueOnce(null)
      });

      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('User not found');

      User.findById = originalFindById;
    });

    it('should handle ValidationError in updateUser', async () => {
      let User = require('../models/userModel').default;
      let mongoose = require('mongoose');
      let originalFindById = User.findById;
      let originalSave = User.prototype.save;
      
      // Mock findById to return a user
      User.findById = jest.fn().mockResolvedValueOnce({
        _id: userId,
        username: 'test',
        email: 'test@example.com',
        save: jest.fn().mockRejectedValueOnce(new mongoose.Error.ValidationError())
      });

      let response = await request(app)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ username: 'newname' });

      expect(response.status).toBe(400);

      User.findById = originalFindById;
    });

  });

  describe('Direct Function Tests - Uncovered Branches', () => {
    it('should handle missing req.user in getProfile', async () => {
      let { getProfile } = require('../controllers/userController');
      let mockReq = { user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await getProfile(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle Error instance in getAllUsers', async () => {
      let User = require('../models/userModel').default;
      let originalFind = User.find;
      User.find = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce(new Error('Database query failed'))
      });

      let response = await request(app).get('/users');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Database query failed');

      User.find = originalFind;
    });

    it('should handle non-Error in getAllUsers', async () => {
      let User = require('../models/userModel').default;
      let originalFind = User.find;
      User.find = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      let response = await request(app).get('/users');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.find = originalFind;
    });

    it('should handle Error instance in getUserById', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce(new Error('User fetch failed'))
      });

      let response = await request(app).get(`/users/${userId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('User fetch failed');

      User.findById = originalFindById;
    });

    it('should handle non-Error in getUserById', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      let response = await request(app).get(`/users/${userId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findById = originalFindById;
    });


    it('should handle Error instance in deleteUser', async () => {
      let User = require('../models/userModel').default;
      let originalFindByIdAndDelete = User.findByIdAndDelete;
      User.findByIdAndDelete = jest.fn().mockRejectedValueOnce(new Error('Delete user failed'));

      let response = await request(app)
        .delete(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Delete user failed');

      User.findByIdAndDelete = originalFindByIdAndDelete;
    });

    it('should handle non-Error in deleteUser', async () => {
      let User = require('../models/userModel').default;
      let originalFindByIdAndDelete = User.findByIdAndDelete;
      User.findByIdAndDelete = jest.fn().mockRejectedValueOnce('Non-Error');

      let response = await request(app)
        .delete(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findByIdAndDelete = originalFindByIdAndDelete;
    });

    it('should handle Error instance in getProfile', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce(new Error('Profile fetch failed'))
      });

      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Profile fetch failed');

      User.findById = originalFindById;
    });

    it('should handle non-Error in getProfile', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      User.findById = jest.fn().mockReturnValueOnce({
        select: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      let response = await request(app)
        .get('/users/profile')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findById = originalFindById;
    });

    it('should handle Error instance in updateUser', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      
      // First call returns a valid user, then we mock save() to throw
      User.findById = jest.fn().mockResolvedValueOnce({
        _id: userId,
        username: 'test',
        email: 'test@test.com',
        save: jest.fn().mockRejectedValueOnce(new Error('Save failed'))
      });

      let response = await request(app)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ username: 'newname' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Save failed');

      User.findById = originalFindById;
    });

    it('should handle non-Error in updateUser', async () => {
      let User = require('../models/userModel').default;
      let originalFindById = User.findById;
      
      // First call returns a valid user, then we mock save() to throw non-Error
      User.findById = jest.fn().mockResolvedValueOnce({
        _id: userId,
        username: 'test',
        email: 'test@test.com',
        save: jest.fn().mockRejectedValueOnce('Non-Error value')
      });

      let response = await request(app)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ username: 'newname' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      User.findById = originalFindById;
    });
  });
});

