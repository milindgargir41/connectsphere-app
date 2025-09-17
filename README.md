# ConnectSphere - Social Media Platform

A modern, streamlined social media platform that prioritizes authentic connections and user privacy over complex algorithms and data harvesting.

## Problem Statement

Traditional social media platforms often suffer from complex interfaces, privacy concerns, and overwhelming features that detract from genuine human connection. Many existing platforms prioritize engagement metrics over user experience, leading to information overload, reduced meaningful interactions, and concerns about data privacy. Users frequently feel overwhelmed by cluttered interfaces and aggressive advertising, while developers struggle with the complexity of modern social media architectures.

## Solution

ConnectSphere addresses these issues by providing a clean, user-focused social media experience built with modern web technologies. The platform emphasizes essential social networking features without the bloat, offering users a secure environment to share content, connect with others, and build meaningful relationships. By using a minimalist approach and focusing on core functionality, ConnectSphere delivers a fast, reliable, and privacy-conscious alternative to mainstream social media platforms.

## Key Features

### User Management
- **Secure Authentication**: JWT-based login system with bcrypt password hashing
- **User Profiles**: Customizable profiles with bio and avatar upload functionality
- **Account Management**: Easy registration and profile editing capabilities

### Content Sharing
- **Post Creation**: Share text posts with optional image uploads
- **Media Support**: Image upload and display with file validation
- **Content Management**: Edit and delete your own posts

### Social Interactions
- **Like System**: Like and unlike posts with real-time count updates
- **User Discovery**: Search for other users and view their profiles
- **Following System**: Follow and unfollow other users to build your network

### User Experience
- **Responsive Design**: Mobile-first approach with cross-device compatibility
- **Theme Support**: Dark and light mode with system preference detection
- **Real-time Updates**: Dynamic content loading and interaction feedback
- **Clean Interface**: Minimalist design focused on content and usability

## Tech Stack & Methodology

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (JWT)
- **Security**: bcryptjs for password hashing, express-rate-limit for API protection
- **File Upload**: Multer for handling image uploads
- **Environment**: dotenv for configuration management

### Frontend
- **Languages**: Vanilla JavaScript, HTML5, CSS3
- **Styling**: Custom CSS with CSS Grid and Flexbox
- **Icons**: Font Awesome
- **Typography**: Google Fonts (Poppins)
- **Responsive Design**: Mobile-first CSS media queries

### Database Schema
- **Users**: Username, password, bio, avatar, timestamps
- **Posts**: Content, images, user references, timestamps
- **Likes**: User-post relationships with timestamps
- **Follows**: User-user relationships for social networking

### Development Methodology
- **RESTful API**: Clean API endpoints following REST principles
- **MVC Pattern**: Separation of concerns between models, views, and controllers
- **Error Handling**: Comprehensive error handling and user feedback
- **Security**: Input validation, XSS prevention, and secure file uploads
- **Performance**: Optimized database queries and efficient asset loading

## How to Setup & Run

### Prerequisites
- Node.js (version 14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- Git (for cloning the repository)

### Installation Steps

1. **Clone the Repository**
   ```bash
   git clone https://github.com/yourusername/connectsphere.git
   cd connectsphere
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   
   Create a `.env` file in the root directory:
   ```env
   # MongoDB Connection
   MONGODB_URI=mongodb://localhost:27017/connectsphere
   # For MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/connectsphere

   # Server Configuration
   PORT=5000

   # JWT Secret (change this to a secure random string)
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

   # Application Limits
   MAX_USERS=100
   MAX_POSTS=100
   ```

4. **Create Required Directories**
   ```bash
   mkdir public/uploads
   touch public/uploads/.gitkeep
   ```

5. **Database Setup**
   
   **Option A - Local MongoDB:**
   - Install MongoDB Community Server
   - Start MongoDB service:
     ```bash
     # On macOS with Homebrew
     brew services start mongodb-community
     
     # On Linux
     sudo systemctl start mongod
     
     # On Windows - MongoDB starts automatically as a service
     ```

   **Option B - MongoDB Atlas:**
   - Create account at [mongodb.com/atlas](https://mongodb.com/atlas)
   - Create a free cluster
   - Add your IP address to the whitelist
   - Create a database user
   - Update the `MONGODB_URI` in your `.env` file

### Running the Application

1. **Development Mode**
   ```bash
   npm run dev
   ```

2. **Production Mode**
   ```bash
   npm start
   ```

3. **Access the Application**
   - Open your browser and navigate to `http://localhost:5000`
   - Create a new account or login with existing credentials

### Project Structure
```
connectsphere/
├── models/
│   └── index.js              # Database schemas
├── public/
│   ├── uploads/              # User uploaded images
│   ├── index.html           # Main HTML file
│   ├── style.css            # Base styles
│   ├── enhanced-styles.css  # Additional styles
│   └── script.js            # Frontend JavaScript
├── server.js                # Main server file
├── package.json             # Dependencies and scripts
├── .env                     # Environment variables (create this)
├── .gitignore              # Git ignore rules
└── README.md               # This file
```

### API Endpoints

#### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/users/register` - User registration

#### Posts
- `GET /api/posts` - Get all posts
- `POST /api/posts` - Create new post
- `PUT /api/posts/:id` - Edit post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/like` - Toggle like on post

#### Users
- `GET /api/users/search/:username` - Search users
- `PUT /api/users/profile` - Update profile
- `POST /api/users/avatar` - Upload avatar
- `POST /api/users/:id/follow` - Follow/unfollow user

### Development Tips

1. **Database Visualization**: Use MongoDB Compass to view your data
2. **API Testing**: Use Postman or Thunder Client for API testing
3. **Debugging**: Check browser console and server logs for errors
4. **File Uploads**: Ensure the `public/uploads/` directory exists and has write permissions

### Troubleshooting

#### Common Issues

1. **MongoDB Connection Error**
   - Verify MongoDB is running
   - Check connection string in `.env`
   - For Atlas: ensure IP is whitelisted

2. **File Upload Issues**
   - Create `public/uploads/` directory
   - Check file permissions
   - Verify multer configuration

3. **Authentication Problems**
   - Check JWT_SECRET in `.env`
   - Clear browser localStorage if needed
   - Verify bcrypt dependency installation

4. **Port Already in Use**
   - Change PORT in `.env` file
   - Kill existing process: `lsof -ti:5000 | xargs kill`

### Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and commit: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

### License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### Future Enhancements

- Real-time messaging system
- Advanced search and filtering
- Post categories and tags
- Email notifications
- Mobile application
- Video upload support
- Advanced privacy controls

---
