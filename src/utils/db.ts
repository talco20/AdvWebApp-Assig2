import mongoose from 'mongoose';
import config from '../config';

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(config.dbUri);
    console.log('Database connected!');
  } catch (err) {
    console.error('DB connection error:', err);
    throw `failed to connect DB: ${err}`;
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('Database disconnected!');
  } catch (err) {
    console.error('DB disconnection error:', err);
  }
};

