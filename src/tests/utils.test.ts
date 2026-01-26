import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../utils/db';
import config from '../config';

// Mock mongoose
jest.mock('mongoose', () => ({
  connect: jest.fn(),
  connection: {
    close: jest.fn()
  }
}));

// Mock config
jest.mock('../config', () => ({
  dbUri: 'mongodb://localhost:27017/test_db'
}));

describe('Database Utilities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Clear console mocks
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('connectDB', () => {
    it('should connect to database successfully', async () => {
      (mongoose.connect as jest.Mock).mockResolvedValueOnce(undefined);

      await connectDB();

      expect(mongoose.connect).toHaveBeenCalledWith(config.dbUri);
      expect(console.log).toHaveBeenCalledWith('Database connected!');
    });

    it('should handle connection error and throw', async () => {
      let connectionError = new Error('Connection failed');
      (mongoose.connect as jest.Mock).mockRejectedValueOnce(connectionError);

      await expect(connectDB()).rejects.toMatch('failed to connect DB');
      expect(console.error).toHaveBeenCalledWith('DB connection error:', connectionError);
    });

    it('should handle non-Error connection failure', async () => {
      (mongoose.connect as jest.Mock).mockRejectedValueOnce('String error');

      await expect(connectDB()).rejects.toMatch('failed to connect DB');
      expect(console.error).toHaveBeenCalledWith('DB connection error:', 'String error');
    });
  });

  describe('disconnectDB', () => {
    it('should disconnect from database successfully', async () => {
      (mongoose.connection.close as jest.Mock).mockResolvedValueOnce(undefined);

      await disconnectDB();

      expect(mongoose.connection.close).toHaveBeenCalled();
      expect(console.log).toHaveBeenCalledWith('Database disconnected!');
    });

    it('should handle disconnection error gracefully', async () => {
      let disconnectError = new Error('Disconnection failed');
      (mongoose.connection.close as jest.Mock).mockRejectedValueOnce(disconnectError);

      await disconnectDB();

      expect(console.error).toHaveBeenCalledWith('DB disconnection error:', disconnectError);
    });

    it('should handle non-Error disconnection failure', async () => {
      (mongoose.connection.close as jest.Mock).mockRejectedValueOnce('String disconnect error');

      await disconnectDB();

      expect(console.error).toHaveBeenCalledWith('DB disconnection error:', 'String disconnect error');
    });
  });
});

