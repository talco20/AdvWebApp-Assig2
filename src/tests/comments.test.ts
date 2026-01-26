import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../utils/db';
import User from '../models/userModel';
import Post from '../models/postModel';
import Comment from '../models/commentModel';

describe('Comment Tests', () => {
  let accessToken: string;
  let userId: string;
  let postId: string;
  let commentId: string;

  beforeAll(async () => {
    await connectDB();
    // Clean up before starting
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});

    // Register and login a user
    let registerResponse = await request(app)
      .post('/auth/register')
      .send({
        username: 'commenttester',
        email: 'comment@example.com',
        password: 'password123'
      });

    if (registerResponse.status === 201 && registerResponse.body.user) {
      accessToken = registerResponse.body.accessToken;
      userId = registerResponse.body.user._id;
    }

    // Create a post
    let postResponse = await request(app)
      .post('/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Test Post for Comments',
        content: 'Content for testing comments'
      });

    postId = postResponse.body._id;
  });

  afterAll(async () => {
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });

  describe('POST /comments', () => {
    it('should create a new comment', async () => {
      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'This is a test comment',
          postId: postId
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('content', 'This is a test comment');
      expect(response.body).toHaveProperty('postId');
      commentId = response.body._id;
    });

    it('should not create comment without authentication', async () => {
      let response = await request(app)
        .post('/comments')
        .send({
          content: 'Unauthorized comment',
          postId: postId
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('No token provided');
    });

    it('should not create comment for non-existent post', async () => {
      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Comment on non-existent post',
          postId: '507f1f77bcf86cd799439011'
        });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /comments', () => {
    it('should get all comments', async () => {
      let response = await request(app).get('/comments');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });

  describe('GET /comments/post/:postId', () => {
    it('should get comments for a specific post', async () => {
      let response = await request(app).get(`/comments/post/${postId}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /comments/user/:userId', () => {
    it('should get comments by a specific user', async () => {
      let response = await request(app).get(`/comments/user/${userId}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /comments/:id', () => {
    it('should get a specific comment by ID', async () => {
      let response = await request(app).get(`/comments/${commentId}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('_id', commentId);
    });
  });

  describe('PUT /comments/:id', () => {
    it('should update own comment', async () => {
      let response = await request(app)
        .put(`/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Updated comment content'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('content', 'Updated comment content');
    });

    it('should not update comment without authentication', async () => {
      let response = await request(app)
        .put(`/comments/${commentId}`)
        .send({
          content: 'Unauthorized update'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /comments/:id', () => {
    it('should not delete comment without authentication', async () => {
      let response = await request(app).delete(`/comments/${commentId}`);

      expect(response.status).toBe(401);
    });

    it('should delete own comment', async () => {
      let response = await request(app)
        .delete(`/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('DELETE /comments', () => {
    it('should delete all comments', async () => {
      let response = await request(app).delete('/comments');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Edge Cases', () => {
    it('should handle comment creation without content', async () => {
      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          postId: postId
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Content is required');
    });

    it('should handle comment creation without postId', async () => {
      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Comment without post'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Post ID is required');
    });

    it('should return empty array for non-existent post comments', async () => {
      let response = await request(app).get('/comments/post/507f1f77bcf86cd799439011');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should return empty array for non-existent user comments', async () => {
      let response = await request(app).get('/comments/user/507f1f77bcf86cd799439011');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should handle non-existent comment in getCommentByID', async () => {
      let response = await request(app)
        .get('/comments/507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Comment not found');
    });

    it('should handle non-existent comment in update', async () => {
      let response = await request(app)
        .put('/comments/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Update' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Comment not found');
    });

    it('should handle non-existent comment in delete', async () => {
      let response = await request(app)
        .delete('/comments/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Comment not found');
    });

    it('should handle invalid post ID format in createComment', async () => {
      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Some content',
          postId: 'invalid-post-id'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle invalid post ID format in getCommentsByPost', async () => {
      let response = await request(app).get('/comments/post/invalid-post-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid post ID format');
    });

    it('should handle invalid user ID format in getCommentsByUser', async () => {
      let response = await request(app).get('/comments/user/invalid-user-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid user ID format');
    });

    it('should handle invalid comment ID format in getCommentByID', async () => {
      let response = await request(app).get('/comments/invalid-comment-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid comment ID format');
    });

    it('should handle invalid comment ID format in update', async () => {
      let response = await request(app)
        .put('/comments/invalid-comment-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Update' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid comment ID format');
    });

    it('should handle invalid comment ID format in delete', async () => {
      let response = await request(app)
        .delete('/comments/invalid-comment-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid comment ID format');
    });
  });

  describe('Authorization Tests', () => {
    it('should prevent updating another user\'s comment', async () => {
      // Create another user
      let otherUserResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'commentother1',
          email: 'commentother1@example.com',
          password: 'password123'
        });

      let otherUserToken = otherUserResponse.body.accessToken;

      // Create a comment by other user
      let commentResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          content: 'Other user comment',
          postId: postId
        });

      let otherUserComment = commentResponse.body._id;

      // Try to update with first user's token
      let response = await request(app)
        .put(`/comments/${otherUserComment}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Trying to update' });

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Not authorized to update this comment');
    });

    it('should prevent deleting another user\'s comment', async () => {
      // Create another user
      let otherUserResponse = await request(app)
        .post('/auth/register')
        .send({
          username: 'commentother2',
          email: 'commentother2@example.com',
          password: 'password123'
        });

      let otherUserToken = otherUserResponse.body.accessToken;

      // Create a comment by other user
      let commentResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          content: 'Other user comment 2',
          postId: postId
        });

      let otherUserComment = commentResponse.body._id;

      // Try to delete with first user's token
      let response = await request(app)
        .delete(`/comments/${otherUserComment}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Not authorized to delete this comment');
    });
  });


  describe('500 Error Handling', () => {
    it('should handle Error instance in getCommentsByUser', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      });

      let response = await request(app).get(`/comments/user/${userId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Database error');

      Comment.find = originalFind;
    });

    it('should handle Error instance in getCommentByID', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFindById = Comment.findById;
      Comment.findById = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          populate: jest.fn().mockRejectedValueOnce(new Error('Query failed'))
        })
      });

      let response = await request(app).get(`/comments/507f1f77bcf86cd799439011`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Query failed');

      Comment.findById = originalFindById;
    });

    it('should handle database errors in getAllComments', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      });

      let response = await request(app).get('/comments');

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');

      Comment.find = originalFind;
    });

    it('should handle non-Error in getAllComments', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce('Non-Error string')
      });

      let response = await request(app).get('/comments');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.find = originalFind;
    });

    it('should handle Error instance in getCommentsByPost', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce(new Error('Find error'))
      });

      let response = await request(app).get(`/comments/post/${postId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Find error');

      Comment.find = originalFind;
    });

    it('should handle non-Error in getCommentsByPost', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      let response = await request(app).get(`/comments/post/${postId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.find = originalFind;
    });

    it('should handle non-Error in getCommentsByUser', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFind = Comment.find;
      Comment.find = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockRejectedValueOnce('Non-Error')
      });

      let response = await request(app).get(`/comments/user/${userId}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.find = originalFind;
    });

    it('should handle non-Error in getCommentByID', async () => {
      let Comment = require('../models/commentModel').default;
      let originalFindById = Comment.findById;
      let mockPopulate = jest.fn().mockReturnThis();
      let mockPopulate2 = jest.fn().mockRejectedValueOnce('Non-Error');
      
      Comment.findById = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          populate: mockPopulate2
        })
      });

      let response = await request(app).get(`/comments/507f1f77bcf86cd799439011`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.findById = originalFindById;
    });

    it('should handle Error instance in deleteComment', async () => {
      let createResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Test', postId: postId });

      let Comment = require('../models/commentModel').default;
      let originalFindById = Comment.findById;
      Comment.findById = jest.fn().mockRejectedValueOnce(new Error('Delete error'));

      let response = await request(app)
        .delete(`/comments/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Delete error');

      Comment.findById = originalFindById;
    });

    it('should handle non-Error in deleteComment', async () => {
      let createResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Test', postId: postId });

      let Comment = require('../models/commentModel').default;
      let originalFindById = Comment.findById;
      Comment.findById = jest.fn().mockRejectedValueOnce('Non-Error');

      let response = await request(app)
        .delete(`/comments/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.findById = originalFindById;
    });

    it('should handle Error instance in deleteAllComments', async () => {
      let Comment = require('../models/commentModel').default;
      let originalDeleteMany = Comment.deleteMany;
      Comment.deleteMany = jest.fn().mockRejectedValueOnce(new Error('Delete all error'));

      let response = await request(app).delete('/comments');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Delete all error');

      Comment.deleteMany = originalDeleteMany;
    });

    it('should handle non-Error in deleteAllComments', async () => {
      let Comment = require('../models/commentModel').default;
      let originalDeleteMany = Comment.deleteMany;
      Comment.deleteMany = jest.fn().mockRejectedValueOnce('Non-Error');

      let response = await request(app).delete('/comments');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.deleteMany = originalDeleteMany;
    });

    it('should handle Error instance in createComment', async () => {
      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockRejectedValueOnce(new Error('Post lookup failed'));

      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Test',
          postId: postId
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Post lookup failed');

      Post.findById = originalFindById;
    });

    it('should handle non-Error exception in createComment', async () => {
      let Post = require('../models/postModel').default;
      let originalFindById = Post.findById;
      Post.findById = jest.fn().mockRejectedValueOnce('String error');

      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Test',
          postId: postId
        });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Post.findById = originalFindById;
    });

    it('should handle Error instance in updateComment', async () => {
      let createResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Original', postId: postId });

      let Comment = require('../models/commentModel').default;
      let originalFindByIdAndUpdate = Comment.findByIdAndUpdate;
      Comment.findByIdAndUpdate = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          populate: jest.fn().mockRejectedValueOnce(new Error('Update failed'))
        })
      });

      let response = await request(app)
        .put(`/comments/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Updated' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Update failed');

      Comment.findByIdAndUpdate = originalFindByIdAndUpdate;
    });

    it('should handle non-Error in updateComment', async () => {
      let createResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Original', postId: postId });

      let Comment = require('../models/commentModel').default;
      let originalFindByIdAndUpdate = Comment.findByIdAndUpdate;
      Comment.findByIdAndUpdate = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          populate: jest.fn().mockRejectedValueOnce('Non-Error')
        })
      });

      let response = await request(app)
        .put(`/comments/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Updated' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('An error occurred');

      Comment.findByIdAndUpdate = originalFindByIdAndUpdate;
    });

    it('should handle ValidationError in createComment', async () => {
      let Comment = require('../models/commentModel').default;
      let mongoose = require('mongoose');
      let originalCreate = Comment.create;
      
      let validationError = new mongoose.Error.ValidationError();
      validationError.message = 'Validation failed';
      Comment.create = jest.fn().mockRejectedValueOnce(validationError);

      let response = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          content: 'Test',
          postId: postId
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');

      Comment.create = originalCreate;
    });

    it('should handle ValidationError in updateComment', async () => {
      let createResponse = await request(app)
        .post('/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Original', postId: postId });

      let Comment = require('../models/commentModel').default;
      let mongoose = require('mongoose');
      let originalFindByIdAndUpdate = Comment.findByIdAndUpdate;
      
      let validationError = new mongoose.Error.ValidationError();
      validationError.message = 'Content validation failed';
      
      Comment.findByIdAndUpdate = jest.fn().mockReturnValueOnce({
        populate: jest.fn().mockReturnValueOnce({
          populate: jest.fn().mockRejectedValueOnce(validationError)
        })
      });

      let response = await request(app)
        .put(`/comments/${createResponse.body._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'Updated' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Content validation failed');

      Comment.findByIdAndUpdate = originalFindByIdAndUpdate;
    });
  });

  describe('Direct Function Tests - Uncovered Branches', () => {
    it('should handle missing req.user in createComment', async () => {
      let { createComment } = require('../controllers/commentController');
      let mockReq = { body: {}, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await createComment(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle missing req.user in updateComment', async () => {
      let { updateComment } = require('../controllers/commentController');
      let mockReq = { params: { id: '123' }, body: {}, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await updateComment(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

    it('should handle missing req.user in deleteComment', async () => {
      let { deleteComment } = require('../controllers/commentController');
      let mockReq = { params: { id: '123' }, user: undefined } as any;
      let mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as any;

      await deleteComment(mockReq, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
    });

  });
});

