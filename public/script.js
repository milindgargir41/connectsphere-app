const API_BASE_URL = '/api';

const appState = {
    user: null,
    token: localStorage.getItem('authToken'),
    posts: [],
    comments: [],
    isAuthenticated: false
};

document.addEventListener('DOMContentLoaded', function() {
    detectPreferredColorScheme();
    initializeApp();
    setupLoginForm();
    
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', handleSystemThemeChange);
    }
});

function escapeHTML(value) {
    if (typeof value !== 'string') return value;
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function setupLoginForm() {
    const loginForm = document.querySelector('.login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            login();
        });
    }
}

async function initializeApp() {
    if (appState.token) {
        try {
            await loadCurrentUser();
            showAuthenticatedUI();
        } catch (error) {
            console.error('Auto-login failed:', error);
            logout();
        }
    } else {
        showLoginUI();
    }
    
    await updateStatCounters();
}

async function apiRequest(url, options = {}) {
    try {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        
        if (appState.token && !options.skipAuth) {
            headers['Authorization'] = `Bearer ${appState.token}`;
        }
        
        if (options.body instanceof FormData) {
            delete headers['Content-Type'];
        }
        
        const response = await fetch(`${API_BASE_URL}${url}`, {
            headers,
            ...options
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

async function login() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    
    if (!username || !password) {
        showNotification('Please enter both username and password', 'error');
        return false;
    }
    
    try {
        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password }),
            skipAuth: true
        });
        
        appState.token = result.token;
        appState.user = result.user;
        appState.isAuthenticated = true;
        
        localStorage.setItem('authToken', result.token);
        
        showNotification('Login successful!', 'success');
        showAuthenticatedUI();
        
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
    
    return false;
}

async function register() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const bio = document.getElementById('user-bio').value.trim();
    
    if (!username || !password) {
        showNotification('Please enter both username and password', 'error');
        return false;
    }
    
    if (username.length < 3 || username.length > 20) {
        showNotification('Username must be between 3 and 20 characters', 'error');
        return false;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return false;
    }
    
    try {
        const result = await apiRequest('/users/register', {
            method: 'POST',
            body: JSON.stringify({ username, password, bio }),
            skipAuth: true
        });
        
        appState.token = result.token;
        appState.user = result.user;
        appState.isAuthenticated = true;
        
        localStorage.setItem('authToken', result.token);
        
        await updateStatCounters();
        
        showNotification('Account created successfully!', 'success');
        showAuthenticatedUI();
        
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        document.getElementById('user-bio').value = '';
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
    
    return false;
}

function logout() {
    appState.token = null;
    appState.user = null;
    appState.isAuthenticated = false;
    
    localStorage.removeItem('authToken');
    showLoginUI();
    showNotification('Logged out successfully', 'success');
}

async function loadCurrentUser() {
    const user = await apiRequest('/auth/me');
    appState.user = user;
    appState.isAuthenticated = true;
    updateUserDisplay();
}

function updateUserDisplay() {
    if (appState.user) {
        const userElements = document.querySelectorAll('.current-username');
        userElements.forEach(el => el.textContent = appState.user.username);
        
        const avatarElements = document.querySelectorAll('.current-user-avatar');
        avatarElements.forEach(el => {
            if (appState.user.avatar) {
                el.src = appState.user.avatar;
                el.style.display = 'block';
            } else {
                el.style.display = 'none';
            }
        });
    }
}

function showRegisterForm() {
    document.body.classList.remove('login-mode');
    const appWrapper = document.querySelector('.app-wrapper');
    if (appWrapper) {
        appWrapper.style.display = 'flex';
    }
    const loginOverlay = document.getElementById('login-overlay');
    if (loginOverlay) {
        loginOverlay.style.display = 'none';
    }
    showSection('register');
}

function showLoginUI() {
    document.body.classList.add('login-mode');
    
    const appWrapper = document.querySelector('.app-wrapper');
    if (appWrapper) {
        appWrapper.style.display = 'none';
    }
    
    const loginOverlay = document.getElementById('login-overlay');
    if (loginOverlay) {
        loginOverlay.style.display = 'flex';
    }
}

function showAuthenticatedUI() {
    document.body.classList.remove('login-mode');
    
    const appWrapper = document.querySelector('.app-wrapper');
    if (appWrapper) {
        appWrapper.style.display = 'flex';
    }
    
    const loginOverlay = document.getElementById('login-overlay');
    if (loginOverlay) {
        loginOverlay.style.display = 'none';
    }
    
    updateUserDisplay();
    showSection('feed');
}

function showSection(sectionId) {
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));
    
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    const sectionTitle = document.getElementById('current-section-title');
    const titles = {
        'login': 'Welcome Back',
        'register': 'Join ConnectSphere',
        'feed': 'Your Feed',
        'profile': 'Your Profile',
        'search': 'Discover Users',
        'create-post': 'Share Something',
        'notifications': 'Notifications'
    };
    
    if (sectionTitle && titles[sectionId]) {
        sectionTitle.textContent = titles[sectionId];
    }
    
    switch(sectionId) {
        case 'feed':
            displayPosts();
            break;
        case 'profile':
            loadUserProfile();
            break;
        case 'search':
            loadSearchPage();
            break;
        case 'notifications':
            loadNotifications();
            break;
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

async function updateStatCounters() {
    try {
        const stats = await apiRequest('/stats', { skipAuth: true });
        const usersEl = document.getElementById('users-count');
        const postsEl = document.getElementById('posts-count');
        const commentsEl = document.getElementById('comments-count');
        
        if (usersEl) usersEl.textContent = stats.users;
        if (postsEl) postsEl.textContent = stats.posts;
        if (commentsEl) commentsEl.textContent = stats.comments;
    } catch (error) {
        console.error('Failed to update counters:', error);
    }
}

async function createPost() {
    const content = document.getElementById('post-content').value.trim();
    const imageFile = document.getElementById('post-image').files[0];
    
    if (!content && !imageFile) {
        showNotification('Please add some content or an image', 'error');
        return false;
    }
    
    try {
        const formData = new FormData();
        if (content) formData.append('content', content);
        if (imageFile) formData.append('image', imageFile);
        
        await apiRequest('/posts', {
            method: 'POST',
            body: formData
        });
        
        await updateStatCounters();
        
        showNotification('Post created successfully!', 'success');
        document.getElementById('post-content').value = '';
        document.getElementById('post-image').value = '';
        
        showSection('feed');
    } catch (error) {
        showNotification(error.message, 'error');
    }
    
    return false;
}

function normalizeSort(sortValue) {
    if (!sortValue) return 'desc';
    const lower = String(sortValue).toLowerCase();
    if (lower === 'latest' || lower === 'desc') return 'desc';
    if (lower === 'oldest' || lower === 'asc') return 'asc';
    return 'desc';
}

async function displayPosts(sortType = 'desc') {
    const postsContainer = document.getElementById('posts-container');
    if (!postsContainer) return;
    
    postsContainer.innerHTML = '<div class="loading">Loading posts...</div>';
    
    try {
        const normalizedSort = normalizeSort(sortType);
        const posts = await apiRequest(`/posts?sort=${normalizedSort}`);
        
        postsContainer.innerHTML = '';
        
        if (posts.length === 0) {
            postsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-alt"></i>
                    <p>No posts yet. Be the first to share something!</p>
                </div>
            `;
            return;
        }
        
        posts.forEach((post) => {
            const postElement = createPostElement(post);
            postsContainer.appendChild(postElement);
        });
        
        const buttons = document.querySelectorAll('.content-filter .filter-button');
        buttons.forEach(btn => btn.classList.remove('active'));
        const activeIdx = normalizedSort === 'asc' ? 1 : 0;
        if (buttons[activeIdx]) buttons[activeIdx].classList.add('active');
        
    } catch (error) {
        postsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Failed to load posts. Please try again.</p>
            </div>
        `;
    }
}

function createPostElement(post) {
    const postDiv = document.createElement('div');
    postDiv.className = 'post';
    postDiv.dataset.postId = post._id;
    
    const date = new Date(post.createdAt);
    const formattedDate = date.toLocaleString();
    
    const isOwner = appState.user && (post.userId?._id === appState.user.id);
    const likeButtonClass = post.userLiked ? 'liked' : '';
    
    postDiv.innerHTML = `
        <div class="post-header">
            <div class="post-author">
                ${post.userId?.avatar ? `<img src="${post.userId.avatar}" class="author-avatar" alt="${escapeHTML(post.username)}">` : '<div class="author-avatar"><i class="fas fa-user"></i></div>'}
                <div class="author-info">
                    <span class="author-name">${escapeHTML(post.username)}</span>
                    <span class="post-time">${formattedDate}</span>
                    ${post.edited ? '<span class="edited-badge">edited</span>' : ''}
                </div>
            </div>
            ${isOwner ? `
                <div class="post-actions">
                    <button onclick="editPost('${post._id}')" class="action-btn">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deletePost('${post._id}')" class="action-btn delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            ` : ''}
        </div>
        
        ${post.content ? `<div class="post-content">${escapeHTML(post.content)}</div>` : ''}
        ${post.image ? `<div class="post-image"><img src="${post.image}" alt="Post image"></div>` : ''}
        
        <div class="post-stats">
            <button onclick="toggleLike('${post._id}')" class="like-btn ${likeButtonClass}">
                <i class="fas fa-heart"></i>
                <span class="like-count">${post.likeCount || 0}</span>
            </button>
            <button onclick="toggleComments('${post._id}')" class="comment-btn">
                <i class="fas fa-comment"></i>
                <span class="comment-count">${post.commentCount || 0}</span>
            </button>
        </div>
        
        <div class="comments-section" id="comments-${post._id}" style="display: none;">
            <div class="add-comment">
                <input type="text" placeholder="Add a comment..." id="comment-input-${post._id}">
                <button onclick="addComment('${post._id}')">Post</button>
            </div>
            <div class="comments-list" id="comments-list-${post._id}"></div>
        </div>
    `;
    
    return postDiv;
}

async function toggleLike(postId) {
    if (!appState.isAuthenticated) {
        showNotification('Please log in to like posts', 'error');
        return;
    }
    
    try {
        const result = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
        const likeBtn = document.querySelector(`[data-post-id="${postId}"] .like-btn`);
        const likeCount = likeBtn.querySelector('.like-count');
        
        if (result.liked) {
            likeBtn.classList.add('liked');
            likeCount.textContent = parseInt(likeCount.textContent) + 1;
        } else {
            likeBtn.classList.remove('liked');
            likeCount.textContent = parseInt(likeCount.textContent) - 1;
        }
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function toggleComments(postId) {
    const commentsSection = document.getElementById(`comments-${postId}`);
    const commentsList = document.getElementById(`comments-list-${postId}`);
    
    if (commentsSection.style.display === 'none') {
        commentsSection.style.display = 'block';
        if (commentsList.children.length === 0) {
            await loadPostComments(postId);
        }
    } else {
        commentsSection.style.display = 'none';
    }
}

async function loadPostComments(postId) {
    const commentsList = document.getElementById(`comments-list-${postId}`);
    
    try {
        const comments = await apiRequest(`/posts/${postId}/comments`, { skipAuth: true });
        
        commentsList.innerHTML = '';
        
        comments.forEach(comment => {
            const commentElement = document.createElement('div');
            commentElement.className = 'comment';
            
            const date = new Date(comment.createdAt);
            const formattedDate = date.toLocaleString();
            
            const isOwner = appState.user && (comment.userId?._id === appState.user.id);
            
            commentElement.innerHTML = `
                <div class="comment-header">
                    <span class="comment-author">${escapeHTML(comment.username)}</span>
                    <span class="comment-time">${formattedDate}</span>
                    ${isOwner ? `<button onclick="deleteComment('${comment._id}')" class="delete-comment-btn"><i class="fas fa-trash"></i></button>` : ''}
                </div>
                <div class="comment-content">${escapeHTML(comment.content)}</div>
            `;
            
            commentsList.appendChild(commentElement);
        });
        
    } catch (error) {
        commentsList.innerHTML = '<div class="error">Failed to load comments</div>';
    }
}

async function addComment(postId) {
    if (!appState.isAuthenticated) {
        showNotification('Please log in to comment', 'error');
        return;
    }
    
    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();
    
    if (!content) {
        showNotification('Comment cannot be empty', 'error');
        return;
    }
    
    try {
        await apiRequest('/comments', {
            method: 'POST',
            body: JSON.stringify({ content, postId })
        });
        
        input.value = '';
        await loadPostComments(postId);
        await updateStatCounters();
        const commentBtn = document.querySelector(`[data-post-id="${postId}"] .comment-btn .comment-count`);
        if (commentBtn) {
            commentBtn.textContent = parseInt(commentBtn.textContent) + 1;
        }
        
        showNotification('Comment added!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function editPost(postId) {
    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    const contentElement = postElement.querySelector('.post-content');
    const currentContent = contentElement.textContent;
    
    const newContent = prompt('Edit your post:', currentContent);
    
    if (newContent === null || newContent.trim() === currentContent) {
        return;
    }
    
    if (!newContent.trim()) {
        showNotification('Post content cannot be empty', 'error');
        return;
    }
    
    try {
        await apiRequest(`/posts/${postId}`, {
            method: 'PUT',
            body: JSON.stringify({ content: newContent.trim() })
        });
        
        contentElement.textContent = newContent.trim();
        const authorInfo = postElement.querySelector('.author-info');
        if (!authorInfo.querySelector('.edited-badge')) {
            authorInfo.innerHTML += '<span class="edited-badge">edited</span>';
        }
        
        showNotification('Post updated successfully', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;
    
    try {
        await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
        document.querySelector(`[data-post-id="${postId}"]`).remove();
        await updateStatCounters();
        showNotification('Post deleted successfully', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteComment(commentId) {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    
    try {
        await apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
        showNotification('Comment deleted successfully', 'success');
        displayPosts();
        await updateStatCounters();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadUserProfile() {
    if (!appState.user) return;
    
    const profileContainer = document.getElementById('profile-container');
    if (!profileContainer) return;
    
    profileContainer.innerHTML = `
        <div class="profile-card">
            <div class="profile-header">
                <div class="profile-avatar">
                    ${appState.user.avatar ? `<img src="${appState.user.avatar}" alt="Avatar">` : '<i class="fas fa-user"></i>'}
                </div>
                <div class="profile-info">
                    <h3>${appState.user.username}</h3>
                    <p class="profile-bio">${appState.user.bio || 'No bio yet'}</p>
                </div>
            </div>
            
            <div class="profile-actions">
                <button onclick="showEditProfile()" class="edit-profile-btn">
                    <i class="fas fa-edit"></i> Edit Profile
                </button>
                <input type="file" id="avatar-upload" accept="image/*" style="display: none" onchange="uploadAvatar()">
                <button onclick="document.getElementById('avatar-upload').click()" class="upload-avatar-btn">
                    <i class="fas fa-camera"></i> Change Avatar
                </button>
                <button onclick="deleteAvatar()" class="upload-avatar-btn delete-avatar-btn">
                    <i class="fas fa-trash"></i> Remove Avatar
                </button>
            </div>
            
            <div class="section-card" style="margin-top:20px; text-align:left;">
                <div class="section-header">
                    <i class="fas fa-user-friends"></i>
                    <h3>Your Network</h3>
                </div>
                <div id="follow-stats" class="user-stats" style="margin-bottom:12px;"></div>
                <div>
                    <h4 style="margin:10px 0;">Following</h4>
                    <div id="following-list"></div>
                </div>
            </div>
        </div>
    `;

    loadFollowStatsAndFollowing();
}

async function loadFollowStatsAndFollowing() {
    try {
        const stats = await apiRequest(`/users/${appState.user.id}/follow-stats`);
        
        const statsEl = document.getElementById('follow-stats');
        if (statsEl) {
            statsEl.innerHTML = `
                <div class="stat-item"><i class="fas fa-user-plus"></i><span>${stats.followingCount} Following</span></div>
                <div class="stat-item"><i class="fas fa-users"></i><span>${stats.followersCount} Followers</span></div>
            `;
        }
        
        const following = await apiRequest(`/users/${appState.user.id}/following`);
        
        const list = document.getElementById('following-list');
        if (list) {
            if (!following.length) {
                list.innerHTML = '<div class="empty-state"><i class="fas fa-user-slash"></i><p>You are not following anyone yet.</p></div>';
            } else {
                list.innerHTML = following.map(u => `
                    <div class="user-search-result" style="margin-bottom:10px;">
                        <div class="user-info">
                            ${u.avatar ? `<img src="${u.avatar}" class="search-avatar">` : '<i class="fas fa-user"></i>'}
                            <div>
                                <strong>${escapeHTML(u.username)}</strong>
                                <p>${escapeHTML(u.bio || '')}</p>
                            </div>
                        </div>
                        <div class="user-actions">
                            <button onclick="unfollowUser('${u._id}')" class="follow-btn" style="background:#ef4444;">Unfollow</button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (e) {
        console.error('Error loading follow stats:', e);
        const list = document.getElementById('following-list');
        if (list) {
            list.innerHTML = '<div class="error">Failed to load following list: ' + e.message + '</div>';
        }
    }
}

async function unfollowUser(userId) {
    try {
        const result = await apiRequest(`/users/${userId}/follow`, { method: 'POST' });
        showNotification(result.message, 'success');
        await loadFollowStatsAndFollowing();
    } catch (e) {
        showNotification(e.message, 'error');
    }
}

function showEditProfile() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Edit Profile</h3>
                <button onclick="this.closest('.modal').remove()" class="close-btn">&times;</button>
            </div>
            <form onsubmit="updateProfile(); return false;">
                <div class="form-group">
                    <label>Bio:</label>
                    <textarea id="edit-bio" rows="4" maxlength="500">${appState.user.bio || ''}</textarea>
                </div>
                <div class="form-actions">
                    <button type="button" onclick="this.closest('.modal').remove()">Cancel</button>
                    <button type="submit">Save Changes</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

async function updateProfile() {
    const bio = document.getElementById('edit-bio').value.trim();
    
    try {
        const result = await apiRequest('/users/profile', {
            method: 'PUT',
            body: JSON.stringify({ bio })
        });
        
        appState.user = result.user;
        document.querySelector('.modal').remove();
        loadUserProfile();
        showNotification('Profile updated successfully!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function uploadAvatar() {
    const file = document.getElementById('avatar-upload').files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('avatar', file);
    
    try {
        const result = await apiRequest('/users/avatar', {
            method: 'POST',
            body: formData
        });
        
        appState.user = result.user;
        loadUserProfile();
        updateUserDisplay();
        showNotification('Avatar updated successfully!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteAvatar() {
    if (!confirm('Remove your avatar?')) return;
    try {
        const result = await apiRequest('/users/avatar', { method: 'DELETE' });
        appState.user = result.user;
        updateUserDisplay();
        await loadUserProfile();
        showNotification('Avatar removed successfully', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function searchUser() {
    const searchUsername = document.getElementById('search-username').value.trim();
    const resultDiv = document.getElementById('search-result');
    
    if (!resultDiv) return;
    
    resultDiv.classList.remove('hidden', 'success', 'error');
    
    if (!searchUsername) {
        resultDiv.textContent = "Please enter a username to search.";
        resultDiv.classList.add('error');
        return false;
    }
    
    try {
        const result = await apiRequest(`/users/search/${encodeURIComponent(searchUsername)}`, { skipAuth: true });
        
        if (result.exists && result.user) {
            resultDiv.innerHTML = `
                <div class="user-search-result success">
                    <div class="user-info">
                        ${result.user.avatar ? `<img src="${result.user.avatar}" class="search-avatar">` : '<i class="fas fa-user"></i>'}
                        <div>
                            <strong>${result.user.username}</strong>
                            <p>${result.user.bio || 'No bio'}</p>
                        </div>
                    </div>
                    <div class="user-actions">
                        <button type="button" onclick="followUser('${result.user._id}', this)" class="follow-btn">Follow</button>
                    </div>
                </div>
            `;
            resultDiv.classList.add('success');
        } else {
            resultDiv.textContent = "User not found.";
            resultDiv.classList.add('error');
        }
    } catch (error) {
        resultDiv.textContent = "Error searching for user.";
        resultDiv.classList.add('error');
    }
    
    return false;
}

async function followUser(userId, btnEl) {
    if (!appState.isAuthenticated) {
        showNotification('Please log in to follow users', 'error');
        return;
    }
    
    try {
        if (btnEl) {
            btnEl.disabled = true;
            btnEl.textContent = 'Please wait...';
        }
        const result = await apiRequest(`/users/${userId}/follow`, { method: 'POST' });
        showNotification(result.message, 'success');
        if (btnEl) {
            btnEl.textContent = result.following ? 'Unfollow' : 'Follow';
            btnEl.style.background = result.following ? '#ef4444' : '';
            btnEl.disabled = false;
        }
        
        if (appState.currentSection === 'profile') {
            await loadFollowStatsAndFollowing();
        }
    } catch (error) {
        showNotification(error.message, 'error');
        if (btnEl) btnEl.disabled = false;
    }
}

function loadSearchPage() {
    const searchInput = document.getElementById('search-username');
    if (searchInput) {
        searchInput.focus();
    }
}

function loadNotifications() {
    const notificationsContainer = document.getElementById('notifications-container');
    if (notificationsContainer) {
        notificationsContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-bell"></i>
                <p>No notifications yet.</p>
            </div>
        `;
    }
}

function toggleTheme() {
    const body = document.body;
    const themeButton = document.getElementById('theme-button');
    
    if (body.classList.contains('dark-theme')) {
        body.classList.remove('dark-theme');
        themeButton.innerHTML = '<i class="fas fa-moon"></i><span>Dark Mode</span>';
        localStorage.setItem('theme', 'light');
    } else {
        body.classList.add('dark-theme');
        themeButton.innerHTML = '<i class="fas fa-sun"></i><span>Light Mode</span>';
        localStorage.setItem('theme', 'dark');
    }
    
    body.classList.add('theme-transition');
    setTimeout(() => {
        body.classList.remove('theme-transition');
    }, 500);
}

function detectPreferredColorScheme() {
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme) {
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            const themeButton = document.getElementById('theme-button');
            if (themeButton) {
                themeButton.innerHTML = '<i class="fas fa-sun"></i><span>Light Mode</span>';
            }
        }
    } else {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.body.classList.add('dark-theme');
            localStorage.setItem('theme', 'dark');
        }
    }
}

function handleSystemThemeChange(e) {
    if (!localStorage.getItem('theme')) { 
        const themeButton = document.getElementById('theme-button');
        if (themeButton) {
            if (e.matches) {
                document.body.classList.add('dark-theme');
                themeButton.innerHTML = '<i class="fas fa-sun"></i><span>Light Mode</span>';
            } else {
                document.body.classList.remove('dark-theme');
                themeButton.innerHTML = '<i class="fas fa-moon"></i><span>Dark Mode</span>';
            }
        }
    }
}

async function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        try {
            await apiRequest('/data/clear', { method: 'DELETE' });
            await updateStatCounters();
            showNotification('All data has been cleared.', 'success');
            
            if (appState.isAuthenticated) {
                logout();
            }
            
        } catch (error) {
            showNotification('Failed to clear data: ' + error.message, 'error');
        }
    }
}