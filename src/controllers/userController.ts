
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import User from '../models/userModel';
import bcrypt from 'bcrypt';
import { IUser } from '../types';

// Get all users
export let getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    let users: IUser[] = await User.find().select('-password -refreshTokens');
    res.status(200).json(users);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get user by ID
export let getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid user ID format' });
      return;
    }
    
    let user: IUser | null = await User.findById(id).select('-password -refreshTokens');
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.status(200).json(user);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Update user
export let updateUser = async (req: Request, res: Response): Promise<void> => {
  try {
    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid user ID format' });
      return;
    }
    
    let username: string | undefined = req.body.username;
    let email: string | undefined = req.body.email;
    let password: string | undefined = req.body.password;
    
    // Check if user exists
    let user: IUser | null = await User.findById(id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    // Update fields
    if (username) user.username = username;
    if (email) user.email = email;
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }
    
    await user.save();
    
    res.status(200).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Delete user
export let deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid user ID format' });
      return;
    }
    
    let user: IUser | null = await User.findByIdAndDelete(id);
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get current user profile
export let getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    
    let user: IUser | null = await User.findById(req.user._id).select('-password -refreshTokens');
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.status(200).json(user);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};
