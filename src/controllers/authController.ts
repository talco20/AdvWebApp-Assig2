import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/userModel';
import config from '../config';
import { AuthTokens, JWTPayload, IUser } from '../types';

let generateTokens = (user: { _id: string; email: string; username: string }): AuthTokens => {
  let payload: JWTPayload = {
    _id: user._id,
    email: user.email,
    username: user.username
  };

  let accessToken: string = jwt.sign(payload, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiration as string
  } as jwt.SignOptions);

  let refreshToken: string = jwt.sign(payload, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshExpiration as string
  } as jwt.SignOptions);

  return { accessToken, refreshToken };
};

// Register a new user
export let register = async (req: Request, res: Response): Promise<void> => {
  try {
    let username: string = req.body.username;
    let email: string = req.body.email;
    let password: string = req.body.password;

    // Validate input
    if (!username || !email || !password) {
      res.status(400).json({ error: 'Username, email, and password are required' });
      return;
    }

    // Check if user already exists
    let existingUser: IUser | null = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      res.status(400).json({ error: 'User with this email or username already exists' });
      return;
    }

    // Hash password
    let hashedPassword: string = await bcrypt.hash(password, 10);

    // Create new user
    let newUser: IUser = await User.create({
      username,
      email,
      password: hashedPassword
    });

    // Generate tokens
    let tokens: AuthTokens = generateTokens({
      _id: newUser._id.toString(),
      email: newUser.email,
      username: newUser.username
    });

    // Save refresh token
    newUser.refreshTokens.push(tokens.refreshToken);
    await newUser.save();

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        _id: newUser._id,
        username: newUser.username,
        email: newUser.email
      },
      ...tokens
    });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Login user
export let login = async (req: Request, res: Response): Promise<void> => {
  try {
    let email: string = req.body.email;
    let password: string = req.body.password;

    // Validate input
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    // Find user
    let user: IUser | null = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Verify password
    let isPasswordValid: boolean = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Generate tokens
    let tokens: AuthTokens = generateTokens({
      _id: user._id.toString(),
      email: user.email,
      username: user.username
    });

    // Save refresh token
    user.refreshTokens.push(tokens.refreshToken);
    await user.save();

    res.status(200).json({
      message: 'Login successful',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email
      },
      ...tokens
    });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Refresh access token
export let refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    let refreshToken: string = req.body.refreshToken;

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token is required' });
      return;
    }

    // Verify refresh token
    let decoded: JWTPayload = jwt.verify(refreshToken, config.jwtRefreshSecret) as JWTPayload;

    // Find user and check if refresh token exists
    let user: IUser | null = await User.findById(decoded._id);
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      res.status(401).json({ error: 'Invalid refresh token' });
      return;
    }

    // Generate new tokens
    let tokens: AuthTokens = generateTokens({
      _id: user._id.toString(),
      email: user.email,
      username: user.username
    });

    // Remove old refresh token and add new one
    user.refreshTokens = user.refreshTokens.filter((token: string) => token !== refreshToken);
    user.refreshTokens.push(tokens.refreshToken);
    await user.save();

    res.status(200).json(tokens);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Refresh token expired' });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid refresh token' });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Logout user
export let logout = async (req: Request, res: Response): Promise<void> => {
  try {
    let refreshToken: string = req.body.refreshToken;

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token is required' });
      return;
    }

    // Verify token
    let decoded: JWTPayload = jwt.verify(refreshToken, config.jwtRefreshSecret) as JWTPayload;

    // Remove refresh token from user
    let user: IUser | null = await User.findById(decoded._id);
    if (user) {
      user.refreshTokens = user.refreshTokens.filter((token: string) => token !== refreshToken);
      await user.save();
    }

    res.status(200).json({ message: 'Logout successful' });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Refresh token expired' });
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid refresh token' });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};