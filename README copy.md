# Assignment 2 - REST API with TypeScript, JWT & Testing

A comprehensive REST API built with **TypeScript**, **Express**, **MongoDB**, **JWT Authentication**, **Jest Testing**, and **Swagger Documentation**.

## 🚀 Features

### Core Functionality
- **Full TypeScript** implementation with strict type checking
- **JWT Authentication** with access and refresh tokens
- **User Management** - Complete CRUD operations for users
- **Post Management** - Create, read, update, delete posts with user authentication
- **Comment System** - Full CRUD for comments on posts
- **Authorization** - Users can only modify their own posts and comments

### Technical Features
- **JWT Refresh Token System** for session management
- **Password Hashing** with bcrypt
- **Comprehensive Jest Tests** with high coverage
- **Swagger Documentation** for all API endpoints
- **TypeScript Strict Mode** for type safety
- **MongoDB with Mongoose** for data persistence

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **MongoDB** (local or MongoDB Atlas)
- **npm** or **yarn**

## 🛠️ Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd Assig1
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment variables:**
```bash
cp .env.example .env
```

Edit `.env` and set your values:
```env
DATABASE_URL=mongodb://localhost:27017/web_app_assignment2
PORT=3000
NODE_ENV=development
JWT_ACCESS_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-key-here
```

4. **Start MongoDB:**
```bash
# macOS with Homebrew:
brew services start mongodb-community

# Or run manually:
mongod --config /opt/homebrew/etc/mongod.conf
```

## 🚀 Running the Application

### Development Mode (with auto-reload):
```bash
npm run dev:watch
```

### Development Mode (single run):
```bash
npm run dev
```

### Production Mode:
```bash
npm run build
npm start
```

The server will start at `http://localhost:3000`

## 📚 API Documentation

### Swagger UI
Access interactive API documentation at:
```
http://localhost:3000/api-docs
```

### REST Client
Use the `rest.rest` file with VS Code REST Client extension to test all endpoints.

## 🔐 Authentication Flow

1. **Register** a new user → Receive access & refresh tokens
2. **Login** with credentials → Receive access & refresh tokens
3. Use **access token** in Authorization header for protected routes:
   ```
   Authorization: Bearer <access_token>
   ```
4. When access token expires, use **refresh token** to get new tokens
5. **Logout** to invalidate refresh token

## 📍 API Endpoints

### Authentication (`/auth`)
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Logout user

### Users (`/users`)
- `GET /users` - Get all users
- `GET /users/profile` - Get current user profile (protected)
- `GET /users/:id` - Get user by ID
- `PUT /users/:id` - Update user (protected)
- `DELETE /users/:id` - Delete user (protected)

### Posts (`/posts`)
- `POST /posts` - Create post (protected)
- `GET /posts` - Get all posts
- `GET /posts?sender=:userId` - Filter posts by sender
- `GET /posts/:id` - Get post by ID
- `PUT /posts/:id` - Update post (protected, owner only)
- `DELETE /posts/:id` - Delete post (protected, owner only)

### Comments (`/comments`)
- `POST /comments` - Create comment (protected)
- `GET /comments` - Get all comments
- `GET /comments/post/:postId` - Get comments for specific post
- `GET /comments/user/:userId` - Get comments by specific user
- `GET /comments/:id` - Get comment by ID
- `PUT /comments/:id` - Update comment (protected, owner only)
- `DELETE /comments/:id` - Delete comment (protected, owner only)

## 🧪 Testing

### Run all tests:
```bash
npm test
```

### Run tests in watch mode:
```bash
npm run test:watch
```

### Generate coverage report:
```bash
npm run test:coverage
```

Test coverage includes:
- ✅ Authentication (register, login, logout, refresh)
- ✅ Post CRUD operations
- ✅ Comment CRUD operations
- ✅ Authorization checks
- ✅ Error handling

## 📁 Project Structure

```
src/
├── config/           # Configuration files
│   ├── index.ts      # Environment configuration
│   └── swagger.ts    # Swagger setup
├── controllers/      # Request handlers
│   ├── authController.ts
│   ├── userController.ts
│   ├── postController.ts
│   └── commentController.ts
├── models/          # Mongoose schemas
│   ├── userModel.ts
│   ├── postModel.ts
│   └── commentModel.ts
├── routes/          # API routes
│   ├── authRoutes.ts
│   ├── userRoutes.ts
│   ├── postRoutes.ts
│   └── commentRoutes.ts
├── middleware/      # Custom middleware
│   └── auth.ts      # JWT authentication
├── types/           # TypeScript type definitions
│   ├── index.ts
│   └── express.d.ts
├── utils/           # Utility functions
│   └── db.ts        # Database connection
├── tests/           # Jest test files
│   ├── auth.test.ts
│   └── posts.test.ts
├── app.ts           # Express app setup
└── server.ts        # Server entry point
```

## 🔧 Development Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Build and run in production mode |
| `npm run dev` | Run in development mode |
| `npm run dev:watch` | Run with auto-reload on changes |
| `npm test` | Run all tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Generate test coverage report |

## 🔑 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | MongoDB connection string | `mongodb://localhost:27017/web_app_assignment2` |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | (required) |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | (required) |

## 🛡️ Security Features

- **Password Hashing** - All passwords hashed with bcrypt (10 rounds)
- **JWT Tokens** - Short-lived access tokens (1h) and long-lived refresh tokens (7d)
- **Token Refresh** - Secure token renewal mechanism
- **Authorization** - Users can only modify their own resources
- **Input Validation** - Mongoose schema validation
- **Error Handling** - Comprehensive error responses

## 📊 Technologies Used

- **TypeScript** - Type-safe JavaScript
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - ODM for MongoDB
- **JWT** - JSON Web Tokens for authentication
- **bcrypt** - Password hashing
- **Jest** - Testing framework
- **Supertest** - HTTP testing
- **Swagger** - API documentation
- **ts-node** - TypeScript execution
- **nodemon** - Development auto-reload

## 👥 Contributors

- **Tal Cohen** - Full TypeScript implementation, JWT authentication, testing, and Swagger documentation

## 📝 Assignment Requirements

- ✅ TypeScript implementation
- ✅ Full CRUD for Users
- ✅ Full CRUD for Posts (from Assignment 1)
- ✅ Full CRUD for Comments (from Assignment 1)
- ✅ User authentication (register, login, logout)
- ✅ JWT with refresh token system
- ✅ Users, Posts, and Comments connected
- ✅ Jest unit tests with coverage
- ✅ Swagger API documentation
- ✅ Collaboration through Git pull requests

## 🔗 Links

- **Swagger Documentation**: http://localhost:3000/api-docs
- **GitHub Repository**: [Your Repo URL]

## 📄 License

This project is for educational purposes as part of a college assignment.

---

**Assignment 2** | REST API with TypeScript, JWT Authentication & Testing
