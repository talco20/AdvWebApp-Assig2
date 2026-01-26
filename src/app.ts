// Tal Cohen - Assignment 2
import express, { Express } from 'express';
import bodyParser from 'body-parser';
import { setupSwagger } from './config/swagger';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import postRoutes from './routes/postRoutes';
import commentRoutes from './routes/commentRoutes';

let app: Express = express();

// Middleware
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Root route
app.get('/', (req, res) => {
  res.send('Assignment 2 - REST API with TypeScript, JWT, and Swagger');
});

// API Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/posts', postRoutes);
app.use('/comments', commentRoutes);

// Setup Swagger documentation
setupSwagger(app);

export default app;

