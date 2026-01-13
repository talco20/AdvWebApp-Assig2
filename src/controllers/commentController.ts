import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Comment from '../models/commentModel';
import Post from '../models/postModel';
import { IComment, IPost } from '../types';

// Create a new comment on a post
export let createComment = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let content: string = req.body.content;
    let postId: string = req.body.postId;
    
    // Validate required fields
    if (!content) {
      res.status(400).json({ error: 'Content is required' });
      return;
    }
    
    if (!postId) {
      res.status(400).json({ error: 'Post ID is required' });
      return;
    }
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      res.status(400).json({ error: 'Invalid post ID format' });
      return;
    }
    
    // Verify the post exists before creating comment
    let postExists: IPost | null = await Post.findById(postId);
    if (!postExists) {
      res.status(404).json({ error: 'Post not found. Cannot create comment.' });
      return;
    }
    
    let newComment: IComment = await Comment.create({
      content,
      user: req.user._id,
      postId
    });
    
    let populatedComment: IComment | null = await Comment.findById(newComment._id)
      .populate('user', 'username email')
      .populate('postId', 'title');
    
    res.status(201).json(populatedComment);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Retrieve all comments from database
export let getAllComments = async (req: Request, res: Response): Promise<void> => {
  try {
    let allComments: IComment[] = await Comment.find()
      .populate('user', 'username email')
      .populate('postId', 'title')
      .sort({ createdAt: -1 });
      
    res.status(200).json(allComments);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get all comments for a specific post
export let getCommentsByPost = async (req: Request, res: Response): Promise<void> => {
  try {
    let postId: string = req.params.postId;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      res.status(400).json({ error: 'Invalid post ID format' });
      return;
    }
    
    let postComments: IComment[] = await Comment.find({ postId })
      .populate('user', 'username email')
      .sort({ createdAt: -1 });
      
    res.status(200).json(postComments);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get all comments by a specific user
export let getCommentsByUser = async (req: Request, res: Response): Promise<void> => {
  try {
    let userId: string = req.params.userId;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Invalid user ID format' });
      return;
    }
    
    let userComments: IComment[] = await Comment.find({ user: userId })
      .populate('postId', 'title')
      .sort({ createdAt: -1 });
      
    res.status(200).json(userComments);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Get a single comment by ID
export let getCommentByID = async (req: Request, res: Response): Promise<void> => {
  try {
    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid comment ID format' });
      return;
    }
    
    let comment: IComment | null = await Comment.findById(id)
      .populate('user', 'username email')
      .populate('postId', 'title');
    
    if (!comment) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    
    res.status(200).json(comment);
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Update an existing comment
export let updateComment = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid comment ID format' });
      return;
    }
    
    let comment: IComment | null = await Comment.findById(id);
    
    if (!comment) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    
    // Check if user is the owner
    if (comment.user.toString() !== req.user._id) {
      res.status(403).json({ error: 'Not authorized to update this comment' });
      return;
    }
    
    let updatedComment: IComment | null = await Comment.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    ).populate('user', 'username email').populate('postId', 'title');
    
    res.status(200).json(updatedComment);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Delete a specific comment
export let deleteComment = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    let id: string = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid comment ID format' });
      return;
    }
    
    let comment: IComment | null = await Comment.findById(id);
    
    if (!comment) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    
    // Check if user is the owner
    if (comment.user.toString() !== req.user._id) {
      res.status(403).json({ error: 'Not authorized to delete this comment' });
      return;
    }
    
    await Comment.findByIdAndDelete(id);
    
    res.status(200).json({
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

// Delete all comments (admin function - use with caution)
export let deleteAllComments = async (req: Request, res: Response): Promise<void> => {
  try {
    let deleteResult: { deletedCount?: number } = await Comment.deleteMany({});
    res.status(200).json({
      message: 'All comments have been deleted',
      count: deleteResult.deletedCount
    });
  } catch (error) {
    let errorMessage: string = error instanceof Error ? error.message : 'An error occurred';
    res.status(500).json({ error: errorMessage });
  }
};

