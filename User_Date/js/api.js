// API 配置和请求函数

// API 基础 URL
const API_BASE_URL = 'http://localhost:3000/api';

// 通用 API 请求函数
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    // 如果有 token，添加到请求头
    const token = localStorage.getItem('authToken');
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...(options.headers || {}),
        },
    };

    try {
        const response = await fetch(url, config);
        const data = await response.json();

        // 如果响应不成功，抛出错误
        if (!response.ok) {
            throw new Error(data.message || `请求失败: ${response.status}`);
        }

        return data;
    } catch (error) {
        // 网络错误或其他错误
        console.error('API 请求错误:', error);
        throw error;
    }
}

// 用户注册 API
async function registerUserAPI(username, email, password) {
    return await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
            username,
            email,
            password,
        }),
    });
}

// 用户登录 API
async function loginUserAPI(usernameOrEmail, password) {
    return await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            usernameOrEmail,
            password,
        }),
    });
}

// 获取当前用户信息 API
async function getCurrentUserAPI() {
    return await apiRequest('/auth/me', {
        method: 'GET',
    });
}

// 更新用户信息 API
async function updateUserProfileAPI(updates) {
    return await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify(updates),
    });
}

// 获取商品列表 API（用于首页/搜索等）
// params: { page, limit, category_id, keyword, min_price, max_price, sort_by, order }
async function getProductsListAPI(params = {}) {
    const query = new URLSearchParams();

    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.category_id) query.append('category_id', params.category_id);
    if (params.keyword) query.append('keyword', params.keyword);
    if (params.min_price) query.append('min_price', params.min_price);
    if (params.max_price) query.append('max_price', params.max_price);
    if (params.sort_by) query.append('sort_by', params.sort_by);
    if (params.order) query.append('order', params.order);

    const queryString = query.toString();
    const endpoint = queryString ? `/products?${queryString}` : '/products';

    return await apiRequest(endpoint, { method: 'GET' });
}



