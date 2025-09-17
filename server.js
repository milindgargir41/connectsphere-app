const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const { User, Post, Comment, Like, Follow } = require('./models');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only images are allowed'));
        }
    }
});

app.use(limiter);
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (!err) {
                req.user = user;
            }
        });
    }
    next();
};

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/connectsphere')
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { userId: user._id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({ 
            token, 
            user: { 
                id: user._id, 
                username: user.username,
                bio: user.bio,
                avatar: user.avatar
            } 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/users/register', async (req, res) => {
    try {
        const { username, password, bio } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }
        
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ error: 'Username already exists' });
        }
        
        const userCount = await User.countDocuments();
        if (userCount >= 100) {
            return res.status(400).json({ error: 'Maximum users reached' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const user = new User({
            username,
            password: hashedPassword,
            bio: bio || '',
            avatar: null
        });
        
        await user.save();
        
        const token = jwt.sign(
            { userId: user._id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.status(201).json({ 
            message: 'User registered successfully', 
            token,
            user: { 
                id: user._id, 
                username: user.username,
                bio: user.bio,
                avatar: user.avatar
            }
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/profile', authenticateToken, async (req, res) => {
    try {
        const { bio } = req.body;
        
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { bio, updatedAt: Date.now() },
            { new: true }
        ).select('-password');
        
        res.json({ message: 'Profile updated successfully', user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/users/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        const avatarUrl = `/uploads/${req.file.filename}`;
        
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { avatar: avatarUrl, updatedAt: Date.now() },
            { new: true }
        ).select('-password');
        
        res.json({ message: 'Avatar updated successfully', user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/users/avatar', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { avatar: null, updatedAt: Date.now() },
            { new: true }
        ).select('-password');
        res.json({ message: 'Avatar removed successfully', user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/posts', optionalAuth, async (req, res) => {
    try {
        const { sort = 'desc' } = req.query;
        const sortOrder = sort === 'asc' ? 1 : -1;
        
        const posts = await Post.find()
            .populate('userId', 'username avatar')
            .sort({ createdAt: sortOrder })
            .lean();
        
        const postsWithStats = await Promise.all(
            posts.map(async (post) => {
                const [commentCount, likeCount, userLiked] = await Promise.all([
                    Comment.countDocuments({ postId: post._id }),
                    Like.countDocuments({ postId: post._id }),
                    req.user ? Like.findOne({ postId: post._id, userId: req.user.userId }) : null
                ]);
                
                return { 
                    ...post, 
                    commentCount, 
                    likeCount,
                    userLiked: !!userLiked
                };
            })
        );
        
        res.json(postsWithStats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/posts', authenticateToken, upload.single('image'), async (req, res) => {
    try {
        const { content } = req.body;
        
        if (!content && !req.file) {
            return res.status(400).json({ error: 'Content or image required' });
        }
        
        const postCount = await Post.countDocuments();
        if (postCount >= 100) {
            return res.status(400).json({ error: 'Post limit reached' });
        }
        
        const user = await User.findById(req.user.userId);
        
        const post = new Post({
            content: content || '',
            username: user.username,
            userId: user._id,
            image: req.file ? `/uploads/${req.file.filename}` : null
        });
        
        await post.save();
        res.status(201).json({ message: 'Post created successfully', post });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.put('/api/posts/:postId', authenticateToken, async (req, res) => {
    try {
        const { content } = req.body;
        const post = await Post.findOne({ _id: req.params.postId, userId: req.user.userId });
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found or not authorized' });
        }
        
        post.content = content;
        post.updatedAt = Date.now();
        await post.save();
        
        res.json({ message: 'Post updated successfully', post });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/posts/:postId', authenticateToken, async (req, res) => {
    try {
        const post = await Post.findOneAndDelete({ _id: req.params.postId, userId: req.user.userId });
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found or not authorized' });
        }
        
        await Promise.all([
            Like.deleteMany({ postId: req.params.postId }),
            Comment.deleteMany({ postId: req.params.postId })
        ]);
        
        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/posts/:postId/like', authenticateToken, async (req, res) => {
    try {
        const existingLike = await Like.findOne({ 
            postId: req.params.postId, 
            userId: req.user.userId 
        });
        
        if (existingLike) {
            await Like.deleteOne({ _id: existingLike._id });
            res.json({ message: 'Post unliked', liked: false });
        } else {
            const like = new Like({
                postId: req.params.postId,
                userId: req.user.userId,
                username: req.user.username
            });
            await like.save();
            res.json({ message: 'Post liked', liked: true });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/posts/:postId/comments', async (req, res) => {
    try {
        const comments = await Comment.find({ postId: req.params.postId })
            .populate('userId', 'username avatar')
            .sort({ createdAt: -1 })
            .lean();
        
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/comments', authenticateToken, async (req, res) => {
    try {
        const { content, postId } = req.body;
        
        if (!content) {
            return res.status(400).json({ error: 'Comment content required' });
        }
        
        const commentCount = await Comment.countDocuments();
        if (commentCount >= 100) {
            return res.status(400).json({ error: 'Comment limit reached' });
        }
        
        const user = await User.findById(req.user.userId);
        
        const comment = new Comment({
            content,
            username: user.username,
            userId: user._id,
            postId
        });
        
        await comment.save();
        res.status(201).json({ message: 'Comment created successfully', comment });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/api/comments/:commentId', authenticateToken, async (req, res) => {
    try {
        const comment = await Comment.findOneAndDelete({ 
            _id: req.params.commentId, 
            userId: req.user.userId 
        });
        
        if (!comment) {
            return res.status(404).json({ error: 'Comment not found or not authorized' });
        }
        
        res.json({ message: 'Comment deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/users/:userId/follow', authenticateToken, async (req, res) => {
    try {
        if (!isValidObjectId(req.params.userId)) {
            return res.status(400).json({ error: 'Invalid user id' });
        }
        if (req.params.userId === req.user.userId) {
            return res.status(400).json({ error: 'Cannot follow yourself' });
        }
        
        const existingFollow = await Follow.findOne({
            followerId: req.user.userId,
            followingId: req.params.userId
        });
        
        if (existingFollow) {
            await Follow.deleteOne({ _id: existingFollow._id });
            res.json({ message: 'User unfollowed', following: false });
        } else {
            const follow = new Follow({
                followerId: req.user.userId,
                followingId: req.params.userId
            });
            await follow.save();
            res.json({ message: 'User followed', following: true });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const isValidObjectId = (id) => {
    try {
        return Boolean(id) && mongoose.Types.ObjectId.isValid(id);
    } catch (_) {
        return false;
    }
};

app.get('/api/users/:userId/follow-stats', async (req, res) => {
    try {
        const { userId } = req.params;
        if (!isValidObjectId(userId)) {
            return res.json({ followersCount: 0, followingCount: 0 });
        }
        const [followersCount, followingCount] = await Promise.all([
            Follow.countDocuments({ followingId: userId }),
            Follow.countDocuments({ followerId: userId })
        ]);
        
        res.json({ followersCount, followingCount });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users/:userId/following', async (req, res) => {
    try {
        const { userId } = req.params;
        if (!isValidObjectId(userId)) return res.json([]);
        const follows = await Follow.find({ followerId: userId }).select('followingId').lean();
        const userIds = follows
            .map(f => f.followingId)
            .filter(id => isValidObjectId(id));
        const users = await User.find({ _id: { $in: userIds } }).select('_id username avatar bio').lean();
        res.json(users);
    } catch (error) {
        console.error('Error fetching following list:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users/:userId/followers', async (req, res) => {
    try {
        const { userId } = req.params;
        if (!isValidObjectId(userId)) return res.json([]);
        const follows = await Follow.find({ followingId: userId }).select('followerId').lean();
        const userIds = follows
            .map(f => f.followerId)
            .filter(id => isValidObjectId(id));
        const users = await User.find({ _id: { $in: userIds } }).select('_id username avatar bio').lean();
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users/count', async (req, res) => {
    try {
        const count = await User.countDocuments();
        res.json({ count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users/search/:username', async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username }).select('-password');
        res.json({ exists: !!user, user: user || null });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/posts/count', async (req, res) => {
    try {
        const count = await Post.countDocuments();
        res.json({ count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/comments', async (req, res) => {
    try {
        const { sort = 'desc' } = req.query;
        const sortOrder = sort === 'asc' ? 1 : -1;
        
        const comments = await Comment.find()
            .populate('postId', 'content')
            .populate('userId', 'username avatar')
            .sort({ createdAt: sortOrder })
            .lean();
        
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/comments/count', async (req, res) => {
    try {
        const count = await Comment.countDocuments();
        res.json({ count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/data/clear', async (req, res) => {
    try {
        await Promise.all([
            User.deleteMany({}),
            Post.deleteMany({}),
            Comment.deleteMany({}),
            Like.deleteMany({}),
            Follow.deleteMany({})
        ]);
        res.json({ message: 'All data cleared successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/stats', async (req, res) => {
    try {
        const [userCount, postCount, commentCount] = await Promise.all([
            User.countDocuments(),
            Post.countDocuments(),
            Comment.countDocuments()
        ]);
        
        res.json({
            users: userCount,
            posts: postCount,
            comments: commentCount
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});