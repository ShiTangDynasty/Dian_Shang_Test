// 管理员后台 API 配置

const ADMIN_API_BASE_URL = 'http://localhost:3000/api';

// 通用 API 请求（管理员后台）
async function adminApiRequest(endpoint, options = {}) {
    const url = `${ADMIN_API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    // 如果有管理员 token，则带上
    const adminToken = localStorage.getItem('adminAuthToken');
    if (adminToken) {
        defaultOptions.headers['Authorization'] = `Bearer ${adminToken}`;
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

        // 先检查响应状态
        if (!response.ok) {
            // 保存状态码用于后续检测
            const status = response.status;
            // 尝试解析错误响应
            let errorMessage = `请求失败: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.message || errorMessage;
            } catch (e) {
                // 如果不是 JSON，使用状态文本
                errorMessage = response.statusText || errorMessage;
            }

            // 检测认证错误类型 - 只针对401/403状态码
            // 401: 未提供token或token无效
            // 403: token过期或权限不足
            const isAuthError401 = status === 401 && /未提供|没有提供|缺少|无效/i.test(errorMessage);
            const isAuthError403 = status === 403;
            const isTokenExpired = status === 401 && /过期/i.test(errorMessage);

            if (isAuthError401 || isAuthError403) {
                // 清除本地存储的管理员认证信息
                localStorage.removeItem('adminAuthToken');
                localStorage.removeItem('adminName');
                localStorage.removeItem('adminId');

                // 抛出一个特殊错误，让调用方通过 catch 块处理
                // 设置一个标志属性，便于调用方识别这是登录过期错误
                const authError = new Error(isTokenExpired ? '登录已过期，请重新登录' : '请先登录再操作');
                authError.isAuthError = true;
                authError.statusCode = status;

                // 显示会话过期对话框
                showSessionExpiredDialog(isTokenExpired ? '登录已过期' : '请先登录');

                throw authError;
            }

            // 其他错误（400, 500等）直接抛出，不触发登录过期对话框
            throw new Error(errorMessage);
        }

        // 解析成功响应
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('管理员 API 请求错误:', error);
        // 如果是网络错误，提供更友好的提示
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error('无法连接到服务器，请检查后端服务是否运行');
        }
        throw error;
    }
}

// 管理员登录 API
async function adminLoginAPI(username, password) {
    return await adminApiRequest('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
    });
}

// ==================== 用户管理 API ====================

// 获取用户列表
async function getUsersListAPI(params = {}) {
    const { page = 1, limit = 10, search = '', status = '' } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const endpoint = `/admin/users${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 获取用户详情
async function getUserDetailAPI(id) {
    return await adminApiRequest(`/admin/users/${id}`, {
        method: 'GET',
    });
}

// 创建用户
async function createUserAPI(userData) {
    return await adminApiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify(userData),
    });
}

// 更新用户
async function updateUserAPI(id, userData) {
    return await adminApiRequest(`/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
    });
}

// 删除用户
async function deleteUserAPI(id) {
    return await adminApiRequest(`/admin/users/${id}`, {
        method: 'DELETE',
    });
}

// 检查用户名唯一性
async function checkUsernameAvailabilityAPI(username, excludeUserId = null) {
    const url = excludeUserId
        ? `/admin/users/check-username/${encodeURIComponent(username)}?excludeId=${excludeUserId}`
        : `/admin/users/check-username/${encodeURIComponent(username)}`;
    return await adminApiRequest(url, {
        method: 'GET'
    });
}

// ==================== 商户管理 API ====================

// 获取商户列表
async function getMerchantsListAPI(params = {}) {
    const { page = 1, limit = 10, search = '', status = '' } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const endpoint = `/admin/merchants${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 获取商户详情
async function getMerchantDetailAPI(id) {
    return await adminApiRequest(`/admin/merchants/${id}`, {
        method: 'GET',
    });
}

// 创建商户
async function createMerchantAPI(merchantData) {
    return await adminApiRequest('/admin/merchants', {
        method: 'POST',
        body: JSON.stringify(merchantData),
    });
}

// 更新商户
async function updateMerchantAPI(id, merchantData) {
    return await adminApiRequest(`/admin/merchants/${id}`, {
        method: 'PUT',
        body: JSON.stringify(merchantData),
    });
}

// 删除商户
async function deleteMerchantAPI(id) {
    return await adminApiRequest(`/admin/merchants/${id}`, {
        method: 'DELETE',
    });
}

// 检查商户用户名唯一性
async function checkMerchantUsernameAvailabilityAPI(username, excludeMerchantId = null) {
    const url = excludeMerchantId
        ? `/admin/merchants/check-username/${encodeURIComponent(username)}?excludeId=${excludeMerchantId}`
        : `/admin/merchants/check-username/${encodeURIComponent(username)}`;
    return await adminApiRequest(url, {
        method: 'GET'
    });
}

// 更新商户账户信息（登录账户、密码、头像）
async function updateMerchantAccountAPI(id, accountData) {
    return await adminApiRequest(`/admin/merchants/${id}/account`, {
        method: 'PUT',
        body: JSON.stringify(accountData),
    });
}

// 更新商户基本信息（店铺信息、联系人、评分、粉丝量等）
async function updateMerchantInfoAPI(id, infoData) {
    return await adminApiRequest(`/admin/merchants/${id}/info`, {
        method: 'PUT',
        body: JSON.stringify(infoData),
    });
}

// ==================== 商户账户信息 API（新版） ====================

// 获取账户信息列表
async function getMerchantAccountsListAPI(params = {}) {
    const { page = 1, limit = 10, search = '', status = '' } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const endpoint = `/admin/merchant-accounts${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 获取单个账户信息
async function getMerchantAccountDetailAPI(id) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}`, {
        method: 'GET',
    });
}

// 更新账户信息
async function updateMerchantAccountDetailAPI(id, accountData) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(accountData),
    });
}

// 更新密码
async function updateMerchantAccountPasswordAPI(id, password) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}/password`, {
        method: 'PUT',
        body: JSON.stringify({ password }),
    });
}

// 更新头像
async function updateMerchantAccountAvatarAPI(id, avatar) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}/avatar`, {
        method: 'PUT',
        body: JSON.stringify({ avatar }),
    });
}

// 更新账户状态
async function updateMerchantAccountStatusAPI(id, status) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
    });
}

// 删除账户
async function deleteMerchantAccountAPI(id) {
    return await adminApiRequest(`/admin/merchant-accounts/${id}`, {
        method: 'DELETE',
    });
}

// 检查用户名唯一性
async function checkMerchantAccountUsernameAPI(username, excludeId = null) {
    const url = excludeId
        ? `/admin/merchant-accounts/check-username?username=${encodeURIComponent(username)}&excludeId=${excludeId}`
        : `/admin/merchant-accounts/check-username?username=${encodeURIComponent(username)}`;
    return await adminApiRequest(url, {
        method: 'GET'
    });
}

// 检查邮箱唯一性
async function checkMerchantAccountEmailAPI(email, excludeId = null) {
    const url = excludeId
        ? `/admin/merchant-accounts/check-email?email=${encodeURIComponent(email)}&excludeId=${excludeId}`
        : `/admin/merchant-accounts/check-email?email=${encodeURIComponent(email)}`;
    return await adminApiRequest(url, {
        method: 'GET'
    });
}

// 创建商户账户
async function createMerchantAccountAPI(accountData) {
    return await adminApiRequest('/admin/merchant-accounts', {
        method: 'POST',
        body: JSON.stringify(accountData),
    });
}

// ==================== 商户店铺信息 API（新版） ====================

// 获取店铺信息列表
async function getMerchantShopsListAPI(params = {}) {
    const { page = 1, limit = 10, search = '' } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);

    const queryString = queryParams.toString();
    const endpoint = `/admin/merchant-shops${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 获取单个店铺信息
async function getMerchantShopDetailAPI(id) {
    return await adminApiRequest(`/admin/merchant-shops/${id}`, {
        method: 'GET',
    });
}

// 根据账户ID获取店铺信息
async function getMerchantShopByAccountAPI(accountId) {
    return await adminApiRequest(`/admin/merchant-shops/by-account/${accountId}`, {
        method: 'GET',
    });
}

// 更新店铺信息
async function updateMerchantShopAPI(id, shopData) {
    return await adminApiRequest(`/admin/merchant-shops/${id}`, {
        method: 'PUT',
        body: JSON.stringify(shopData),
    });
}

// 更新店铺Logo
async function updateMerchantShopLogoAPI(id, logo) {
    return await adminApiRequest(`/admin/merchant-shops/${id}/logo`, {
        method: 'PUT',
        body: JSON.stringify({ logo }),
    });
}

// 更新店铺评分
async function updateMerchantShopRatingAPI(id, rating) {
    return await adminApiRequest(`/admin/merchant-shops/${id}/rating`, {
        method: 'PUT',
        body: JSON.stringify({ rating }),
    });
}

// 更新粉丝数量
async function updateMerchantShopFollowersAPI(id, followers) {
    return await adminApiRequest(`/admin/merchant-shops/${id}/followers`, {
        method: 'PUT',
        body: JSON.stringify({ followers }),
    });
}

// 删除店铺
async function deleteMerchantShopAPI(id) {
    return await adminApiRequest(`/admin/merchant-shops/${id}`, {
        method: 'DELETE',
    });
}

// 创建店铺
async function createMerchantShopAPI(shopData) {
    return await adminApiRequest('/admin/merchant-shops', {
        method: 'POST',
        body: JSON.stringify(shopData),
    });
}

// ==================== 商户联立查询 API ====================

// 获取完整商户信息（账户+店铺）
async function getFullMerchantAPI(merchantId) {
    return await adminApiRequest(`/admin/merchants/${merchantId}/full`, {
        method: 'GET',
    });
}

// 获取完整商户列表（联立查询）
async function getFullMerchantListAPI(params = {}) {
    const { page = 1, limit = 10, search = '' } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);

    const queryString = queryParams.toString();
    const endpoint = `/admin/merchants/full-list${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 创建完整商户（同时创建账户和店铺）
async function createFullMerchantAPI(data) {
    return await adminApiRequest('/admin/merchants/full', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

// ==================== 商品管理 API ====================

// 获取商品列表（管理员端）
async function getProductsListAPI(params = {}) {
    const { page = 1, limit = 10, search = '', merchant_id, category, status } = params;
    const queryParams = new URLSearchParams();
    if (page) queryParams.append('page', page);
    if (limit) queryParams.append('limit', limit);
    if (search) queryParams.append('search', search);
    if (merchant_id) queryParams.append('merchant_id', merchant_id);
    if (category) queryParams.append('category', category);
    if (status) queryParams.append('status', status);

    const queryString = queryParams.toString();
    const endpoint = `/products/admin/list${queryString ? '?' + queryString : ''}`;
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// 获取单个商品详情（管理员端）
async function getProductDetailAPI(id) {
    return await adminApiRequest(`/products/admin/${id}`, {
        method: 'GET',
    });
}

// 创建商品
async function createProductAPI(productData) {
    return await adminApiRequest('/products/admin', {
        method: 'POST',
        body: JSON.stringify(productData),
    });
}

// 更新商品
async function updateProductAPI(id, productData) {
    return await adminApiRequest(`/products/admin/${id}`, {
        method: 'PUT',
        body: JSON.stringify(productData),
    });
}

// 更新商品状态
async function updateProductStatusAPI(id, status) {
    return await adminApiRequest(`/products/admin/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
    });
}

// 删除商品
async function deleteProductAPI(id) {
    return await adminApiRequest(`/products/admin/${id}`, {
        method: 'DELETE',
    });
}

// ==================== 分类管理 API ====================

// 获取分类列表（树形结构）
async function getCategoriesListAPI() {
    return await adminApiRequest('/categories/admin/list', {
        method: 'GET',
    });
}

// 获取分类列表（扁平结构）
async function getCategoriesFlatAPI() {
    return await adminApiRequest('/categories/admin/flat', {
        method: 'GET',
    });
}

// 获取单个分类详情
async function getCategoryDetailAPI(id) {
    return await adminApiRequest(`/categories/admin/${id}`, {
        method: 'GET',
    });
}

// 创建分类
async function createCategoryAPI(categoryData) {
    return await adminApiRequest('/categories/admin', {
        method: 'POST',
        body: JSON.stringify(categoryData),
    });
}

// 更新分类
async function updateCategoryAPI(id, categoryData) {
    return await adminApiRequest(`/categories/admin/${id}`, {
        method: 'PUT',
        body: JSON.stringify(categoryData),
    });
}

// 删除分类
async function deleteCategoryAPI(id) {
    return await adminApiRequest(`/categories/admin/${id}`, {
        method: 'DELETE',
    });
}

// ==================== 会话过期处理 ====================

// 会话过期对话框样式
const sessionExpiredStyle = document.createElement('style');
sessionExpiredStyle.textContent = `
    .session-expired-modal { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; }
    .session-expired-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.5); }
    .session-expired-dialog { position: relative; background: var(--bg-primary, #fff); border-radius: 12px; padding: 32px; max-width: 400px; width: 90%; text-align: center; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); }
    .session-expired-icon { font-size: 48px; margin-bottom: 16px; }
    .session-expired-title { font-size: 20px; font-weight: 600; color: var(--text-primary, #333); margin-bottom: 12px; }
    .session-expired-message { font-size: 14px; color: var(--text-secondary, #666); margin-bottom: 24px; line-height: 1.6; }
    .session-expired-btn { padding: 12px 32px; font-size: 15px; font-weight: 500; border-radius: 8px; cursor: pointer; transition: all 0.2s ease; border: none; }
    .session-expired-btn-primary { background: var(--primary-color, #4a90e2); color: white; }
    .session-expired-btn-primary:hover { background: var(--primary-color-hover, #3a7bd5); transform: translateY(-2px); }
`;
document.head.appendChild(sessionExpiredStyle);

// 显示会话过期对话框
// title: 对话框标题（可选，默认"登录已过期"）
function showSessionExpiredDialog(title = '登录已过期') {
    // 移除已存在的对话框
    const existingModal = document.querySelector('.session-expired-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // 根据标题设置不同的图标和消息
    const isLoginRequired = title === '请先登录';
    const icon = isLoginRequired ? '🔑' : '⏰';
    const message = isLoginRequired
        ? '您还没有登录，请登录后再进行操作。'
        : '您的登录状态已过期，请重新登录以继续操作。';

    // 创建对话框 HTML
    const modalHtml = `
        <div class="session-expired-modal" id="sessionExpiredModal">
            <div class="session-expired-overlay"></div>
            <div class="session-expired-dialog">
                <div class="session-expired-icon">${icon}</div>
                <h3 class="session-expired-title">${title}</h3>
                <p class="session-expired-message">${message}</p>
                <button class="session-expired-btn session-expired-btn-primary" onclick="goToLogin()">
                    重新登录
                </button>
            </div>
        </div>
    `;

    // 添加到页面
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // 绑定点击事件
    document.querySelector('.session-expired-overlay').addEventListener('click', goToLogin);
}

// 跳转到登录页
function goToLogin() {
    // 清除可能残留的本地存储
    localStorage.removeItem('adminAuthToken');
    localStorage.removeItem('adminName');
    localStorage.removeItem('adminId');

    // 跳转到登录页
    window.location.href = 'login.html';
}


// 获取SKU库列表（可作为模板）
async function getSkuLibraryAPI(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/products/admin/skus/library?${queryString}` : '/products/admin/skus/library';
    return await adminApiRequest(endpoint, {
        method: 'GET',
    });
}

// ==================== 图片上传 API ====================

// 上传单张图片
async function uploadImageAPI(file, uploadType = 'product') {
    const formData = new FormData();
    formData.append('image', file);

    const adminToken = localStorage.getItem('adminAuthToken');

    try {
        const response = await fetch(`${ADMIN_API_BASE_URL}/upload/image?type=${uploadType}`, {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            return {
                success: false,
                message: result.message || '上传失败'
            };
        }

        return result;
    } catch (error) {
        console.error('图片上传错误:', error);
        return {
            success: false,
            message: '网络错误，请检查服务器是否运行'
        };
    }
}

// 上传多张图片
async function uploadImagesAPI(files, uploadType = 'product') {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('images', files[i]);
    }

    const adminToken = localStorage.getItem('adminAuthToken');

    try {
        const response = await fetch(`${ADMIN_API_BASE_URL}/upload/images?type=${uploadType}`, {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': `Bearer ${adminToken}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            return {
                success: false,
                message: result.message || '上传失败'
            };
        }

        return result;
    } catch (error) {
        console.error('图片上传错误:', error);
        return {
            success: false,
            message: '网络错误，请检查服务器是否运行'
        };
    }
}

// 删除图片
async function deleteImageAPI(imageUrl) {
    return await adminApiRequest('/upload/image', {
        method: 'DELETE',
        body: JSON.stringify({ url: imageUrl }),
    });
}

// ==================== 销量统计 API ====================

// 获取商品销量统计
async function getProductSalesAPI(productId, months = 12) {
    return await adminApiRequest(`/sales/product/${productId}?months=${months}`);
}

// 获取商品每日销售明细
async function getProductDailySalesAPI(productId, startDate = null, endDate = null) {
    let url = `/sales/product/${productId}/daily`;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (params.toString()) url += '?' + params.toString();
    return await adminApiRequest(url);
}

// 批量获取商品销量
async function getBatchSalesAPI(productIds) {
    return await adminApiRequest('/sales/batch', {
        method: 'POST',
        body: JSON.stringify({ productIds })
    });
}

// 添加销量记录
async function addSalesRecordAPI(data) {
    return await adminApiRequest('/sales', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

// 获取销量统计（管理员）
async function getSalesStatsAPI(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await adminApiRequest(`/sales/admin/stats${queryString ? '?' + queryString : ''}`);
}

// 重建历史销量数据
async function rebuildSalesDataAPI(type = 'all', startDate = null, endDate = null) {
    return await adminApiRequest('/sales/rebuild', {
        method: 'POST',
        body: JSON.stringify({ type, startDate, endDate })
    });
}

// 自定义日期范围查询销量
async function getSalesByRangeAPI(startDate, endDate, productIds = null) {
    return await adminApiRequest('/sales/range', {
        method: 'POST',
        body: JSON.stringify({
            startDate,
            endDate,
            productIds
        })
    });
}

// ==================== 评价管理 API ====================

// 获取商品评价列表
async function getProductReviewsAPI(productId, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await adminApiRequest(`/reviews/product/${productId}${queryString ? '?' + queryString : ''}`);
}

// 获取评价列表（管理员）
async function getReviewsListAPI(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await adminApiRequest(`/reviews/admin/list${queryString ? '?' + queryString : ''}`);
}

// 回复评价
async function replyReviewAPI(reviewId, replyContent) {
    return await adminApiRequest(`/reviews/${reviewId}/reply`, {
        method: 'PUT',
        body: JSON.stringify({ reply_content: replyContent })
    });
}

// 更新评价状态
async function updateReviewStatusAPI(reviewId, status) {
    return await adminApiRequest(`/reviews/${reviewId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    });
}

// 删除评价
async function deleteReviewAPI(reviewId) {
    return await adminApiRequest(`/reviews/${reviewId}`, {
        method: 'DELETE'
    });
}

// 获取评价详情
async function getReviewDetailAPI(reviewId) {
    return await adminApiRequest(`/reviews/${reviewId}`);
}
