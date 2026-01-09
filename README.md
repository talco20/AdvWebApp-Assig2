# Advanced Web Applications - Assignment 2

## Team Members
- Tal Cohen
- Shahar Miller

## Project Overview
This is a RESTful API built with **TypeScript**, **Node.js**, **Express**, and **MongoDB** for the Advanced Web Applications course. This project includes JWT authentication, Swagger documentation, and comprehensive testing.

## Technologies Used
- **TypeScript** - Type-safe JavaScript
- **Node.js** & **Express** - Backend framework
- **MongoDB** & **Mongoose** - Database
- **JWT** - Authentication
- **Swagger** - API documentation
- **Jest** - Testing framework
- **bcrypt** - Password hashing

## Prerequisites
Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **MongoDB** (running locally or MongoDB Atlas account)
- **TypeScript** (installed globally or via npm)

## Installation & Setup

### 1. Clone the Repository
```bash
git clone git@github.com:talco20/AdvWebApp-Assig2.git
cd AdvWebApp-Assig2
```

### 2. Install Dependencies
```bash
npm install
```

This will install all required dependencies including:
- Production dependencies (Express, Mongoose, JWT, Swagger, etc.)
- Development dependencies (TypeScript, Jest, ts-node, nodemon, etc.)

### 3. Configure Environment Variables
Create a `.env` file in the root directory:

```bash
touch .env
```

Add the following environment variables to your `.env` file:

```env
# Server Configuration
PORT=3000

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/advwebapp-assig2

# JWT Configuration
JWT_ACCESS_SECRET=your_jwt_access_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
```

**Important:** Replace the JWT secrets with your own secure random strings.

### 4. Start MongoDB
Make sure MongoDB is running on your system:

**macOS (using Homebrew):**
```bash
brew services start mongodb-community
```

**Linux:**
```bash
sudo systemctl start mongod
```

**Windows:**
```bash
net start MongoDB
```

**Or use MongoDB Atlas** (cloud):
- Update `MONGODB_URI` in `.env` with your Atlas connection string

### 5. Build the TypeScript Project
Compile TypeScript to JavaScript:

```bash
npm run build
```

This creates a `dist/` folder with compiled JavaScript files.

### 6. Start the Server

**Production mode:**
```bash
npm start
```

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Development mode (with nodemon watch):**
```bash
npm run dev:watch
```

The server will start on `http://localhost:3000`

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Build and run the production server |
| `npm run dev` | Run development server with ts-node |
| `npm run dev:watch` | Run development server with auto-reload |
| `npm test` | Run Jest tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |

## API Documentation

Once the server is running, access the interactive Swagger documentation at:

```
http://localhost:3000/api-docs
```

The Swagger UI provides:
- Complete API endpoint documentation
- Request/response schemas
- Interactive API testing
- Authentication examples

## API Endpoints

### Posts
- `POST /posts` - Create a new post
- `GET /posts` - Get all posts (supports filtering by sender)
- `GET /posts/:id` - Get a specific post by ID
- `PUT /posts/:id` - Update a post
- `DELETE /posts/:id` - Delete a post

### Comments
- `POST /comments` - Create a new comment
- `GET /comments` - Get all comments
- `GET /comments/:postId` - Get comments for a specific post
- `GET /comments/user/:username` - Get comments by a specific user
- `GET /comments/getComment/:id` - Get a specific comment by ID
- `PUT /comments/:id` - Update a comment
- `DELETE /comments/:id` - Delete a specific comment
- `DELETE /comments` - Delete all comments

## Project Structure
```
AdvWebApp-Assig2/
├── src/
│   ├── app.ts              # Express app configuration
│   ├── server.ts           # Server entry point
│   ├── config/
│   │   ├── index.ts        # Configuration settings
│   │   └── swagger.ts      # Swagger setup
│   ├── controllers/        # Request handlers
│   │   ├── postController.ts
│   │   └── commentController.ts
│   ├── models/             # Mongoose schemas
│   │   ├── postModel.ts
│   │   └── commentModel.ts
│   ├── routes/             # API routes
│   │   ├── postRoutes.ts
│   │   └── commentRoutes.ts
│   ├── middleware/         # Custom middleware
│   │   └── auth.ts
│   ├── types/              # TypeScript type definitions
│   │   ├── index.ts
│   │   └── express.d.ts
│   └── utils/              # Utility functions
│       └── db.ts           # Database connection
├── dist/                   # Compiled JavaScript (generated)
├── node_modules/           # Dependencies (generated)
├── package.json            # Project dependencies
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode (auto-rerun on file changes):
```bash
npm run test:watch
```

Generate coverage report:
```bash
npm run test:coverage
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongosh` (should connect successfully)
- Check your `MONGODB_URI` in `.env`
- Verify network connectivity if using MongoDB Atlas

### TypeScript Compilation Errors
- Run `npm run build` to see detailed error messages
- Ensure all dependencies are installed: `npm install`
- Check TypeScript version: `npx tsc --version`

### Port Already in Use
If port 3000 is already in use:
- Change `PORT` in your `.env` file
- Or stop the process using port 3000

### Module Not Found Errors
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again
- Rebuild: `npm run build`

## Development Workflow

1. Make changes to TypeScript files in `src/`
2. Run in development mode: `npm run dev:watch`
3. Test your changes: `npm test`
4. Build for production: `npm run build`
5. Commit and push changes

## Branch Strategy
- `main` - Production-ready code
- `feature/*` - Feature branches for new functionality
- Work in branches and create PRs for review before merging to main

## License
ISC

## Authors
- Tal Cohen
- Shahar Miller

---

**Course:** Advanced Web Applications  
**Assignment:** 2  
**Institution:** College of Management Academic Studies
