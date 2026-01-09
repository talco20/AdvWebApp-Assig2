import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

let options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Assignment 2 - REST API Documentation',
      version: '2.0.0',
      description: 'REST API with TypeScript, JWT Authentication, and Full CRUD operations',
      contact: {
        name: 'Tal Cohen',
        email: 'tal@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', description: 'User ID' },
            username: { type: 'string', description: 'Username' },
            email: { type: 'string', format: 'email', description: 'User email address' },
            createdAt: { type: 'string', format: 'date-time', description: 'Creation timestamp' },
            updatedAt: { type: 'string', format: 'date-time', description: 'Last update timestamp' }
          },
          required: ['username', 'email']
        },
        UserBasic: {
          type: 'object',
          description: 'Basic user information (populated reference)',
          properties: {
            _id: { type: 'string', description: 'User ID' },
            username: { type: 'string', description: 'Username' },
            email: { type: 'string', format: 'email', description: 'User email' }
          }
        },
        Post: {
          type: 'object',
          properties: {
            _id: { type: 'string', description: 'Post ID' },
            title: { type: 'string', description: 'Post title' },
            content: { type: 'string', description: 'Post content' },
            sender: {
              oneOf: [
                { type: 'string', description: 'User ID (when not populated)' },
                { $ref: '#/components/schemas/UserBasic' }
              ],
              description: 'Post author - can be User ID or populated User object'
            },
            createdAt: { type: 'string', format: 'date-time', description: 'Creation timestamp' },
            updatedAt: { type: 'string', format: 'date-time', description: 'Last update timestamp' }
          },
          required: ['title', 'content', 'sender']
        },
        PostBasic: {
          type: 'object',
          description: 'Basic post information (populated reference)',
          properties: {
            _id: { type: 'string', description: 'Post ID' },
            title: { type: 'string', description: 'Post title' }
          }
        },
        Comment: {
          type: 'object',
          properties: {
            _id: { type: 'string', description: 'Comment ID' },
            content: { type: 'string', description: 'Comment content' },
            user: {
              oneOf: [
                { type: 'string', description: 'User ID (when not populated)' },
                { $ref: '#/components/schemas/UserBasic' }
              ],
              description: 'Comment author - can be User ID or populated User object'
            },
            postId: {
              oneOf: [
                { type: 'string', description: 'Post ID (when not populated)' },
                { $ref: '#/components/schemas/PostBasic' }
              ],
              description: 'Associated post - can be Post ID or populated Post object'
            },
            createdAt: { type: 'string', format: 'date-time', description: 'Creation timestamp' }
          },
          required: ['content', 'user', 'postId']
        },
        AuthResponse: {
          type: 'object',
          properties: {
            message: { type: 'string', description: 'Success message' },
            user: { $ref: '#/components/schemas/User' },
            accessToken: { type: 'string', description: 'JWT access token' },
            refreshToken: { type: 'string', description: 'JWT refresh token' }
          }
        },
        TokenRefreshRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string', description: 'Refresh token' }
          }
        },
        TokenRefreshResponse: {
          type: 'object',
          properties: {
            accessToken: { type: 'string', description: 'New JWT access token' },
            refreshToken: { type: 'string', description: 'New JWT refresh token' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Error message' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/routes/*.ts', './dist/routes/*.js']
};

let swaggerSpec = swaggerJsdoc(options);

export const setupSwagger = (app: Express): void => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  console.log('Swagger documentation available at /api-docs');
};

export default swaggerSpec;

