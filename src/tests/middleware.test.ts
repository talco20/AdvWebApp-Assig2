import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../middleware/auth';
import config from '../config';

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {}
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    nextFunction = jest.fn();
  });

  it('should authenticate valid token and call next', () => {
    let validToken = jwt.sign(
      { _id: '123', email: 'test@example.com', username: 'testuser' },
      config.jwtAccessSecret,
      { expiresIn: '1h' }
    );

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    let reqWithUser = mockRequest as Request & { user?: any };
    expect(reqWithUser.user).toBeDefined();
    expect(reqWithUser.user?._id).toBe('123');
    expect(reqWithUser.user?.email).toBe('test@example.com');
    expect(reqWithUser.user?.username).toBe('testuser');
    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('should reject request without authorization header', () => {
    mockRequest.headers = {};

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'No token provided' });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should reject request without Bearer prefix', () => {
    mockRequest.headers = {
      authorization: 'InvalidToken123'
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'No token provided' });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should reject expired token', (done) => {
    let expiredToken = jwt.sign(
      { _id: '123', email: 'test@example.com', username: 'testuser' },
      config.jwtAccessSecret,
      { expiresIn: '-1s' }
    );

    mockRequest.headers = {
      authorization: `Bearer ${expiredToken}`
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Token expired' });
    expect(nextFunction).not.toHaveBeenCalled();
    done();
  });

  it('should reject malformed token', () => {
    mockRequest.headers = {
      authorization: 'Bearer malformed.token.here'
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Invalid token' });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should reject token with invalid signature', () => {
    let tokenWithWrongSecret = jwt.sign(
      { _id: '123', email: 'test@example.com', username: 'testuser' },
      'wrong-secret',
      { expiresIn: '1h' }
    );

    mockRequest.headers = {
      authorization: `Bearer ${tokenWithWrongSecret}`
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Invalid token' });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should handle generic authentication failure', () => {
    // Mock jwt.verify to throw a generic error
    jest.spyOn(jwt, 'verify').mockImplementationOnce(() => {
      throw new Error('Generic auth error');
    });

    mockRequest.headers = {
      authorization: 'Bearer sometoken'
    };

    authMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authentication failed' });
    expect(nextFunction).not.toHaveBeenCalled();

    jest.restoreAllMocks();
  });
});

