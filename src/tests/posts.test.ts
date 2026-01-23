import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../utils/db';
import User from '../models/userModel';
import Post from '../models/postModel';
import Comment from '../models/commentModel';

describe('Posts Tests', () => {
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    await connectDB();
    // Clean up before starting
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    // Clean up after all tests
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });

  beforeEach(async () => {
    // Clean up before each test
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});

    let response = await request(app)
      .post('/auth/register')
      .send({
        username: 'posttester',
        email: 'posttest@example.com',
        password: 'password123'
      });

    if (response.status === 201 && response.body.user) {
      accessToken = response.body.accessToken;
      userId = response.body.user._id;
    }
  });

  describe('POST /posts', () => {
    it('should create a new post when authenticated', async () => {
      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post',
          content: 'This is a test post'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('title', 'Test Post');
      expect(response.body).toHaveProperty('content', 'This is a test post');
    });

    it('should not create post without authentication', async () => {
      const response = await request(app)
        .post('/posts')
        .send({
          title: 'Test Post',
          content: 'This is a test post'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /posts', () => {
    beforeEach(async () => {
      await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post 1',
          content: 'Content 1'
        });

      await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post 2',
          content: 'Content 2'
        });
    });

    it('should get all posts', async () => {
      const response = await request(app).get('/posts');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });

    it('should filter posts by sender', async () => {
      const response = await request(app)
        .get(`/posts?sender=${userId}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });
  });

  describe('GET /posts/:id', () => {
    it('should get a specific post by ID', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post',
          content: 'Test Content'
        });

      const postId = createResponse.body._id;

      const response = await request(app).get(`/posts/${postId}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('title', 'Test Post');
    });
  });

  describe('PUT /posts/:id', () => {
    it('should update own post', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Original Title',
          content: 'Original Content'
        });

      const postId = createResponse.body._id;

      const response = await request(app)
        .put(`/posts/${postId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Updated Title',
          content: 'Updated Content'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('title', 'Updated Title');
    });

    it('should not update without authentication', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post',
          content: 'Test Content'
        });

      const postId = createResponse.body._id;

      const response = await request(app)
        .put(`/posts/${postId}`)
        .send({
          title: 'Updated Title'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /posts/:id', () => {
    it('should delete own post', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Post',
          content: 'Test Content'
        });

      const postId = createResponse.body._id;

      const response = await request(app)
        .delete(`/posts/${postId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Post deleted successfully');
    });

    it('should not delete without authentication', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Post to Delete',
          content: 'This post will be deleted'
        });

      const postId = createResponse.body._id;

      const response = await request(app)
        .delete(`/posts/${postId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('Validation and Edge Cases', () => {
    it('should handle missing title', async () => {
      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Content without title'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title and content are required');
    });

    it('should handle missing content', async () => {
      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Title without content'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title and content are required');
    });

    it('should handle invalid post ID format', async () => {
      const response = await request(app)
        .get('/posts/invalid-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle invalid sender ID format', async () => {
      const response = await request(app)
        .get('/posts?sender=invalid-sender-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid sender ID format');
    });

    it('should return 404 for posts by non-existent sender', async () => {
      const response = await request(app)
        .get('/posts?sender=507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('No posts found for this sender');
    });

    it('should handle invalid post ID in getPostById', async () => {
      const response = await request(app)
        .get('/posts/invalid-post-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle non-existent post ID in getPostById', async () => {
      const response = await request(app)
        .get('/posts/507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Post not found');
    });

    it('should handle invalid post ID in updatePost', async () => {
      const response = await request(app)
        .put('/posts/invalid-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'New title' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle non-existent post ID in updatePost', async () => {
      const response = await request(app)
        .put('/posts/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'New title' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Post not found');
    });

    it('should handle invalid post ID in deletePost', async () => {
      const response = await request(app)
        .delete('/posts/invalid-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle non-existent post ID in deletePost', async () => {
      const response = await request(app)
        .delete('/posts/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Post not found');
    });

    it('should handle update with empty body', async () => {
      // Create a post first
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Original',
          content: 'Original content'
        });

      const response = await request(app)
        .put(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({});

      // Empty body should still update successfully (no changes)
      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Original');
      expect(response.body.content).toBe('Original content');
    });
  });

  describe('Authorization Tests', () => {
    it('should prevent updating another user\'s post', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'postsother1',
          email: 'postsother1@example.com',
          password: 'password123'
        });

      const otherUserToken = otherUserResponse.body.accessToken;

      // Create a post by other user
      const postResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          title: 'Other User Post',
          content: 'Other User Content'
        });

      const otherUserPost = postResponse.body._id;

      // Try to update with first user's token
      const response = await request(app)
        .put(`/posts/${otherUserPost}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Trying to update' });

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Not authorized to update this post');
    });

    it('should prevent deleting another user\'s post', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'postsother2',
          email: 'postsother2@example.com',
          password: 'password123'
        });

      const otherUserToken = otherUserResponse.body.accessToken;

      // Create a post by other user
      const postResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          title: 'Other User Post 2',
          content: 'Other User Content 2'
        });

      const otherUserPost = postResponse.body._id;

      // Try to delete with first user's token
      const response = await request(app)
        .delete(`/posts/${otherUserPost}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Not authorized to delete this post');
    });
  });

  describe('500 Error Handling', () => {
    it('should handle Error instance in getAllPosts', async () => {
      let Post = require('../models/postModel').default;
      let originalFind = Post.find;
      Post.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      });

      const response = await request(app).get('/posts');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Database error');

      Post.find = originalFind;
    });

    it('should handle non-Error in getAllPosts', async () => {
      let Post = require('../models/postModel').default;
      let originalFind = Post.find;
      Post.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      const response = await request(app).get('/posts');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.find = originalFind;
    });

    it('should handle Error instance in getPostById', async () => {
      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockRejectedValueOnce(new Error('Find post error'))
      });

      const response = await request(app).get(`/posts/507f1f77bcf86cd799439011`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Find post error');

      Post.findById = originalFindById;
    });

    it('should handle non-Error in getPostById', async () => {
      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      const response = await request(app).get(`/posts/507f1f77bcf86cd799439011`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.findById = originalFindById;
    });

    it('should handle Error instance in updatePost', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Test', content: 'Test' });

      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockRejectedValueOnce(new Error('Update lookup error'));

      const response = await request(app)
        .put(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Updated' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Update lookup error');

      Post.findById = originalFindById;
    });

    it('should handle non-Error in updatePost', async () => {
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Test', content: 'Test' });

      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockRejectedValueOnce('Non-Error');

      const response = await request(app)
        .put(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Updated' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.findById = originalFindById;
    });

    it('should handle Error instance in addPost', async () => {
      let Post = require('../models/postModel').default;
      let originalCreate = Post.create;
      Post.create = jest.fn().mockRejectedValueOnce(new Error('Create post failed'));

      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test',
          content: 'Test content'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Create post failed');

      Post.create = originalCreate;
    });

    it('should handle non-Error exceptions in addPost', async () => {
      let Post = require('../models/postModel').default;
      let originalCreate = Post.create;
      Post.create = jest.fn().mockRejectedValueOnce('String error');

      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test',
          content: 'Test content'
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.create = originalCreate;
    });

    it('should handle ValidationError in addPost', async () => {
      let Post = require('../models/postModel').default;
      let mongoose = require('mongoose');
      let originalCreate = Post.create;
      
      let validationError = new mongoose.Error.ValidationError();
      validationError.message = 'Post validation failed';
      Post.create = jest.fn().mockRejectedValueOnce(validationError);

      const response = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test',
          content: 'Test content'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Post validation failed');

      Post.create = originalCreate;
    });
  });

  describe('Direct Function Tests - Uncovered Branches', () => {
    it('should handle missing req.user in addPost', async () => {
      let { addPost } = require('../controllers/postController');
      let mockReq = { body: {}, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await addPost(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle missing req.user in updatePost', async () => {
      let { updatePost } = require('../controllers/postController');
      let mockReq = { params: { id: '123' }, body: {}, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await updatePost(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle missing req.user in deletePost', async () => {
      let { deletePost } = require('../controllers/postController');
      let mockReq = { params: { id: '123' }, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await deletePost(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle Error instance in deletePost', async () => {
      // Create a test post first
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Test', content: 'Test' });

      let Post = require('../models/postModel').default;
      let originalFindByIdAndDelete = Post.findByIdAndDelete;
      Post.findByIdAndDelete = jest.fn().mockRejectedValueOnce(new Error('Delete failed'));

      const response = await request(app)
        .delete(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Delete failed');

      Post.findByIdAndDelete = originalFindByIdAndDelete;
    });

    it('should handle non-Error exception in deletePost', async () => {
      // Create a test post first
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Test', content: 'Test' });

      let Post = require('../models/postModel').default;
      let originalFindByIdAndDelete = Post.findByIdAndDelete;
      Post.findByIdAndDelete = jest.fn().mockRejectedValueOnce(123);

      const response = await request(app)
        .delete(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.findByIdAndDelete = originalFindByIdAndDelete;
    });

    it('should handle ValidationError when updating post with empty title', async () => {
      // Create a post first
      const createResponse = await request(app)
        .post('/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Original', content: 'Original content' });

      // Try to update with empty title (violates required validation)
      const response = await request(app)
        .put(`/posts/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: '', content: 'Updated content' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });
});

