import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';
import { JWTPayload } from '../types';

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    let authHeader: string | undefined = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    let token: string = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    let decoded: JWTPayload = jwt.verify(token, config.jwtAccessSecret) as JWTPayload;
    
    req.user = {
      _id: decoded._id,
      email: decoded.email,
      username: decoded.username
    };
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    res.status(401).json({ error: 'Authentication failed' });
  }
};

