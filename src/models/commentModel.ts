import mongoose, { Schema, Model } from 'mongoose';
import { IComment } from '../types';

let commentSchema: Schema<IComment> = new Schema<IComment>({
  content: {
    type: String,
    required: [true, 'Content is required']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: [true, 'Post ID is required']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

let Comment: Model<IComment> = mongoose.model<IComment>('Comment', commentSchema);
export default Comment;

