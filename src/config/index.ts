import dotenv from 'dotenv';

dotenv.config();

let config = {
  port: process.env.PORT || 3000,
  dbUri: process.env.DATABASE_URL || 'mongodb://localhost:27017/web_app_assignment2',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'your-access-secret-key-change-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production',
  jwtAccessExpiration: '1h',
  jwtRefreshExpiration: '7d',
  nodeEnv: process.env.NODE_ENV || 'development'
};

export default config;

