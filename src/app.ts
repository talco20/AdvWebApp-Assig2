// Tal Cohen - Assignment 2
import express, { Express } from 'express';
import bodyParser from 'body-parser';
import { setupSwagger } from './config/swagger';
import postRoutes from './routes/postRoutes';
import commentRoutes from './routes/commentRoutes';

let app: Express = express();

// Middleware
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Root route
app.get('/', (req, res) => {
  res.send('Advanced Web Applications - Assignment 2 - Shahar Miller & Tal Cohen - REST API with TypeScript, JWT, and Swagger');
});

// API Routes
app.use('/post', postRoutes);
app.use('/comment', commentRoutes);

// Setup Swagger documentation
setupSwagger(app);

export default app;

