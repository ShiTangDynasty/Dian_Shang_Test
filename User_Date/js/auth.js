// 用户认证相关功能

// 获取当前登录用户
function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

// 设置当前登录用户
function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
}

// 清除当前登录用户
function clearCurrentUser() {
    localStorage.removeItem('currentUser');
}

// 检查是否已登录
function isLoggedIn() {
    return getCurrentUser() !== null;
}

// 简单的 token 工具，保持与 api.js 使用的键一致
function setAuthToken(token) {
    if (token) {
        localStorage.setItem('authToken', token);
    }
}

function getAuthToken() {
    return localStorage.getItem('authToken');
}

function clearAuthToken() {
    localStorage.removeItem('authToken');
}

// 注册用户（连接后端数据库）
async function registerUser(username, email, password) {
    // 前端验证
    if (!username || !email || !password) {
        return { success: false, message: '请填写所有字段' };
    }

    if (username.length < 3 || username.length > 20) {
        return { success: false, message: '用户名长度应在3-20个字符之间' };
    }

    if (password.length < 6) {
        return { success: false, message: '密码长度至少6位' };
    }

    // 邮箱格式验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return { success: false, message: '邮箱格式不正确' };
    }

    try {
        // 调用后端 API
        const response = await registerUserAPI(username, email, password);
        
        if (response.success) {
            return { 
                success: true, 
                message: response.message || '注册成功',
                data: response.data
            };
        } else {
            return { 
                success: false, 
                message: response.message || '注册失败' 
            };
        }
    } catch (error) {
        console.error('注册错误:', error);
        // 处理网络错误或服务器错误
        if (error.message.includes('fetch')) {
            return { success: false, message: '网络错误，请检查后端服务是否运行' };
        }
        return { success: false, message: error.message || '注册失败，请稍后重试' };
    }
}

// 登录用户（连接后端数据库）
async function loginUser(usernameOrEmail, password) {
    // 前端验证
    if (!usernameOrEmail || !password) {
        return { success: false, message: '请填写用户名和密码' };
    }

    try {
        // 调用后端 API
        const response = await loginUserAPI(usernameOrEmail, password);
        
        if (response.success && response.data) {
            const { user, token } = response.data;
            
            // 保存 token 和用户信息
            if (token) {
                setAuthToken(token);
            }
            setCurrentUser(user);
            
            return { 
                success: true, 
                message: response.message || '登录成功',
                user: user
            };
        } else {
            return { 
                success: false, 
                message: response.message || '登录失败' 
            };
        }
    } catch (error) {
        console.error('登录错误:', error);
        // 处理网络错误或服务器错误
        if (error.message.includes('fetch')) {
            return { success: false, message: '网络错误，请检查后端服务是否运行' };
        }
        return { success: false, message: error.message || '登录失败，请稍后重试' };
    }
}

// 退出登录
function logout() {
    clearCurrentUser();
    clearAuthToken(); // 清除 token
    updateUserInfo();
    // 如果当前在需要登录的页面，跳转到首页
    if (window.location.pathname.includes('checkout.html') || 
        window.location.pathname.includes('cart.html')) {
        window.location.href = 'index.html';
    }
}

// 更新页面上的用户信息显示
function updateUserInfo() {
    const userInfoEl = document.getElementById('userInfo');
    if (!userInfoEl) return;

    const user = getCurrentUser();
    if (user) {
        userInfoEl.innerHTML = `
            <a href="profile.html" class="profile-link" title="个人信息">
                <span class="user-avatar-small">${user.username.charAt(0).toUpperCase()}</span>
                <span class="user-name">${user.username}</span>
            </a>
            <span>|</span>
            <a href="javascript:void(0)" onclick="logout()" class="logout-link">退出</a>
        `;
    } else {
        userInfoEl.innerHTML = `
            <a href="login.html" class="login-link">登录</a>
            <span>|</span>
            <a href="register.html" class="register-link">注册</a>
        `;
    }
}

// 更新用户数据（编辑个人信息时使用，连接后端数据库）
async function updateUserData(userId, updates) {
    try {
        // 调用后端 API
        const response = await updateUserProfileAPI(updates);
        
        if (response.success && response.data) {
            // 如果更新的是当前登录用户，同时更新 currentUser
            const currentUser = getCurrentUser();
            if (currentUser && currentUser.id === userId) {
                const updatedCurrentUser = {
                    ...currentUser,
                    ...response.data
                };
                setCurrentUser(updatedCurrentUser);
                updateUserInfo(); // 更新页面显示
            }
            
            return { 
                success: true, 
                message: response.message || '更新成功',
                data: response.data
            };
        } else {
            return { 
                success: false, 
                message: response.message || '更新失败' 
            };
        }
    } catch (error) {
        console.error('更新用户信息错误:', error);
        // 处理网络错误或服务器错误
        if (error.message.includes('fetch')) {
            return { success: false, message: '网络错误，请检查后端服务是否运行' };
        }
        return { success: false, message: error.message || '更新失败，请稍后重试' };
    }
}

// 页面加载时尝试用 token 同步当前用户信息并刷新展示
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', function() {
        const token = getAuthToken();
        if (token && typeof getCurrentUserAPI === 'function') {
            getCurrentUserAPI()
                .then(res => {
                    if (res && res.data) {
                        setCurrentUser(res.data);
                    }
                })
                .catch(() => {
                    // token 失效则清理
                    clearAuthToken();
                    clearCurrentUser();
                })
                .finally(updateUserInfo);
        } else {
            updateUserInfo();
        }
    });
}


