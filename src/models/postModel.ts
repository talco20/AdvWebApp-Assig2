import mongoose, { Schema, Model } from 'mongoose';
import { IPost } from '../types';

let postSchema: Schema<IPost> = new Schema<IPost>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true
    },
    content: {
      type: String,
      required: [true, 'Content is required']
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender is required']
    }
  },
  { timestamps: true }
);

let Post: Model<IPost> = mongoose.model<IPost>('Post', postSchema);
export default Post;

