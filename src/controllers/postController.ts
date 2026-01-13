import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Post from '../models/postModel';
import { IPost } from '../types';

// Create a new post
export let addPost = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let title: string = req.body.title;
    let content: string = req.body.content;
    
    // Validate required fields
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' });
      return;
    }
    
    let newPost: IPost = await Post.create({
      title,
      content,
      sender: req.user._id
    });
    
    let populatedPost: IPost | null = await Post.findById(newPost._id).populate('sender', 'username email');
    
    res.status(201).json(populatedPost);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get all posts or filter by sender
export let getAllPosts_senderId = async (req: Request, res: Response): Promise<void> => {
  try {
    let sender: string | undefined = req.query.sender as string | undefined;
    
    if (sender) {
      // Validate ObjectId format
      if (!mongoose.Types.ObjectId.isValid(sender)) {
        res.status(400).json({ error: 'Invalid sender ID format' });
        return;
      }
      
      let filteredPosts: IPost[] = await Post.find({ sender: sender as string })
        .populate('sender', 'username email')
        .sort({ createdAt: -1 });
        
      if (filteredPosts.length === 0) {
        res.status(404).json({ error: 'No posts found for this sender' });
        return;
      }
      res.status(200).json(filteredPosts);
      return;
    }
    
    let posts: IPost[] = await Post.find()
      .populate('sender', 'username email')
      .sort({ createdAt: -1 });
      
    res.status(200).json(posts);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get a single post by ID
export let getPostById = async (req: Request, res: Response): Promise<void> => {
  try {
    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid post ID format' });
      return;
    }
    
    let post: IPost | null = await Post.findById(id).populate('sender', 'username email');
    
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    
    res.status(200).json(post);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Update a post
export let updatePost = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid post ID format' });
      return;
    }
    
    let post: IPost | null = await Post.findById(id);
    
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    
    // Check if user is the owner
    if (post.sender.toString() !== req.user._id) {
      res.status(403).json({ error: 'Not authorized to update this post' });
      return;
    }
    
    let updatedPost: IPost | null = await Post.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    ).populate('sender', 'username email');
    
    res.status(200).json(updatedPost);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Delete a post
export let deletePost = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid post ID format' });
      return;
    }
    
    let post: IPost | null = await Post.findById(id);
    
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    
    // Check if user is the owner
    if (post.sender.toString() !== req.user._id) {
      res.status(403).json({ error: 'Not authorized to delete this post' });
      return;
    }
    
    await Post.findByIdAndDelete(id);
    
    res.status(200).json({ message: 'Post deleted successfully' });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

