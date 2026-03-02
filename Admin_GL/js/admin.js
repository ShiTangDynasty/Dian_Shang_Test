// 管理员后台业务逻辑

// ==================== 工具函数 ====================

/**
 * HTML 转义函数 - 防止 XSS 攻击
 * @param {string} text - 需要转义的文本
 * @returns {string} - 转义后的文本
 */
function escapeHtml(text) {
    if (text === null || text === undefined) {
        return '';
    }
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}

// ==================== 登录功能 ====================

function handleAdminLogin() {
    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value;
    const messageEl = document.getElementById('loginMessage');

    if (!username || !password) {
        showMessage(messageEl, '请填写用户名和密码', 'error');
        return;
    }

    const result = adminLogin(username, password);
    
    if (result.success) {
        showMessage(messageEl, result.message, 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } else {
        showMessage(messageEl, result.message, 'error');
    }
}

async function handleAdminLogout() {
    const confirmed = await showConfirmDialog({
        title: '退出登录',
        message: '确定要退出登录吗？',
        confirmText: '退出登录',
        cancelText: '取消',
        confirmType: 'danger'
    });
    
    if (confirmed) {
        adminLogout();
        showToast('已退出登录', 'success', 2000);
        // 延迟跳转，让用户看到成功提示
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 500);
    }
}

function showMessage(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = `form-message ${type}`;
}

function showElementAs(el, mode = 'block') {
    if (!el) return;
    el.classList.remove('u-display-none', 'is-hidden', 'is-block', 'is-flex', 'is-inline-flex', 'is-table');
    if (mode === 'flex') {
        el.classList.add('is-flex');
    } else if (mode === 'inline-flex') {
        el.classList.add('is-inline-flex');
    } else if (mode === 'table') {
        el.classList.add('is-table');
    } else {
        el.classList.add('is-block');
    }
}

function hideElement(el) {
    if (!el) return;
    el.classList.remove('is-block', 'is-flex', 'is-inline-flex', 'is-table');
    el.classList.add('is-hidden');
}

// ==================== 首页概览 ====================

function normalizeDashboardCount(value) {
    const count = Number(value);
    return Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
}

function renderDashboardStats(stats) {
    const usersEl = document.getElementById('totalUsers');
    const merchantsEl = document.getElementById('totalMerchants');
    const productsEl = document.getElementById('totalProducts');
    const ordersEl = document.getElementById('totalOrders');

    if (usersEl) usersEl.textContent = normalizeDashboardCount(stats.totalUsers);
    if (merchantsEl) merchantsEl.textContent = normalizeDashboardCount(stats.totalMerchants);
    if (productsEl) productsEl.textContent = normalizeDashboardCount(stats.totalProducts);
    if (ordersEl) ordersEl.textContent = normalizeDashboardCount(stats.totalOrders);
}

function getLocalDashboardStats() {
    const users = getAllUsers();
    const merchants = getAllMerchants();
    const products = getAllProducts();
    const orders = localStorage.getItem('orders');
    const ordersList = orders ? JSON.parse(orders) : [];

    return {
        totalUsers: users.length,
        totalMerchants: merchants.length,
        totalProducts: products.length,
        totalOrders: ordersList.length
    };
}

async function getBackendDashboardStats() {
    if (
        typeof getUsersListAPI !== 'function'
        || typeof getMerchantsListAPI !== 'function'
        || typeof getProductsListAPI !== 'function'
        || typeof getSalesByRangeAPI !== 'function'
    ) {
        throw new Error('首页统计 API 未加载');
    }

    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = '2000-01-01';

    const [usersResult, merchantsResult, productsResult, ordersResult] = await Promise.allSettled([
        getUsersListAPI({ page: 1, limit: 1 }),
        getMerchantsListAPI({ page: 1, limit: 1 }),
        getProductsListAPI({ page: 1, limit: 1 }),
        getSalesByRangeAPI(startDate, endDate)
    ]);

    const stats = {
        totalUsers: 0,
        totalMerchants: 0,
        totalProducts: 0,
        totalOrders: 0
    };

    let hasBackendData = false;

    if (usersResult.status === 'fulfilled' && usersResult.value?.success) {
        stats.totalUsers = normalizeDashboardCount(usersResult.value.data?.pagination?.total);
        hasBackendData = true;
    }

    if (merchantsResult.status === 'fulfilled' && merchantsResult.value?.success) {
        stats.totalMerchants = normalizeDashboardCount(merchantsResult.value.data?.pagination?.total);
        hasBackendData = true;
    }

    if (productsResult.status === 'fulfilled' && productsResult.value?.success) {
        stats.totalProducts = normalizeDashboardCount(productsResult.value.data?.pagination?.total);
        hasBackendData = true;
    }

    if (ordersResult.status === 'fulfilled' && ordersResult.value?.success) {
        stats.totalOrders = normalizeDashboardCount(ordersResult.value.summary?.total_orders);
        hasBackendData = true;
    }

    return { stats, hasBackendData };
}

async function initDashboard() {
    // 更新管理员名称
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEls = document.querySelectorAll('#adminName');
        adminNameEls.forEach(el => {
            if (el) el.textContent = admin.name || admin.username;
        });
    }

    try {
        const { stats, hasBackendData } = await getBackendDashboardStats();
        if (hasBackendData) {
            renderDashboardStats(stats);
            return;
        }
    } catch (error) {
        console.error('加载首页后端统计失败:', error);
    }

    // 后端不可用时，降级为本地兼容数据
    renderDashboardStats(getLocalDashboardStats());
}

// ==================== 用户管理 ====================

let currentUsers = [];
let currentUserPage = 1;
const usersPerPage = 10;

let totalUsers = 0;
let totalPages = 1;
let currentSearch = '';
let currentStatusFilter = '';

function initUsersPage() {
    // 更新管理员名称
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    loadUsers();
}

async function loadUsers() {
    try {
        const searchInput = document.getElementById('userSearch');
        const searchKeyword = searchInput ? searchInput.value.trim() : '';
        
        const params = {
            page: currentUserPage,
            limit: usersPerPage,
            search: searchKeyword,
            status: currentStatusFilter
        };

        const response = await getUsersListAPI(params);
        
        if (response && response.success && response.data) {
            currentUsers = response.data.users || [];
            totalUsers = response.data.pagination?.total || 0;
            totalPages = response.data.pagination?.totalPages || 1;
            renderUsers();
        } else {
            console.error('获取用户列表失败:', response);
            showUserMessage('获取用户列表失败', 'error');
        }
    } catch (error) {
        console.error('加载用户列表错误:', error);
        showUserMessage(error.message || '加载用户列表失败，请检查网络连接', 'error');
        currentUsers = [];
        renderUsers();
    }
}

function renderUsers() {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    if (currentUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="u-table-empty">暂无用户数据</td></tr>';
        renderUserPagination();
        return;
    }

    // 性别映射
    const genderMap = {
        'male': '男',
        'female': '女',
        'other': '其他',
        'unknown': '未知'
    };

    tbody.innerHTML = currentUsers.map(user => {
        const genderText = genderMap[user.gender] || '未知';
        return `
        <tr>
            <td>${user.id}</td>
            <td>${user.username || '-'}</td>
            <td>${user.email || '-'}</td>
            <td>${user.phone || '-'}</td>
            <td>${genderText}</td>
            <td>${formatDate(user.created_at || user.createdAt)}</td>
            <td><span class="status-badge status-${user.status || 'active'}">${user.status === 'active' ? '正常' : user.status === 'inactive' ? '禁用' : '封禁'}</span></td>
            <td>
                <div class="action-buttons">
                    <a href="edit-user.html?id=${user.id}" class="action-btn action-btn-edit">编辑</a>
                    <button class="action-btn action-btn-delete" onclick="deleteUserConfirm(${user.id})">删除</button>
                </div>
            </td>
        </tr>
        `;
    }).join('');

    renderUserPagination();
}

function renderUserPagination() {
    const paginationEl = document.getElementById('userPagination');
    if (!paginationEl) return;
    
    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }

    let html = '';
    html += `<button onclick="goToUserPage(${currentUserPage - 1})" ${currentUserPage === 1 ? 'disabled' : ''}>上一页</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentUserPage - 2 && i <= currentUserPage + 2)) {
            html += `<button class="${i === currentUserPage ? 'active' : ''}" onclick="goToUserPage(${i})">${i}</button>`;
        } else if (i === currentUserPage - 3 || i === currentUserPage + 3) {
            html += `<span>...</span>`;
        }
    }
    
    html += `<button onclick="goToUserPage(${currentUserPage + 1})" ${currentUserPage === totalPages ? 'disabled' : ''}>下一页</button>`;
    paginationEl.innerHTML = html;
}

function goToUserPage(page) {
    if (page < 1 || page > totalPages) return;
    currentUserPage = page;
    loadUsers();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleUserSearch(event) {
    if (event.key === 'Enter') {
        performUserSearch();
    }
}

function performUserSearch() {
    currentUserPage = 1;
    loadUsers();
}

// ==================== 新增用户页面 ====================

function initAddUserPage() {
    // 更新管理员名称
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }
    
    // 设置字段验证
    setupFieldValidation();
    
    // 设置密码确认字段的实时验证
    const passwordField = document.getElementById('userPassword');
    const passwordConfirmField = document.getElementById('userPasswordConfirm');
    
    if (passwordField && passwordConfirmField) {
        // 当密码字段改变时，也验证密码确认
        passwordField.addEventListener('input', function() {
            if (passwordConfirmField.value) {
                validatePasswordConfirm();
            }
        });
    }
}

// 头像相关变量
let avatarBase64 = null;
let originalAvatarBase64 = null; // 用于检测头像是否更改

// 压缩图片
function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                
                // 计算新尺寸，保持宽高比
                if (width > height) {
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height;
                        height = maxHeight;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                // 转换为 Base64，使用 JPEG 格式以减小文件大小
                const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedBase64);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// 处理头像选择
async function handleAvatarSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // 验证文件类型
    if (!file.type.startsWith('image/')) {
        showUserMessage('请选择图片文件', 'error');
        return;
    }
    
    // 验证文件大小（2MB）
    if (file.size > 2 * 1024 * 1024) {
        showUserMessage('图片大小不能超过 2MB', 'error');
        return;
    }
    
    try {
        // 显示加载提示
        showUserMessage('正在处理图片...', 'info');
        
        // 压缩图片（最大 800x800，质量 0.8）
        const compressedBase64 = await compressImage(file, 800, 800, 0.8);
        
        // 检查压缩后的 Base64 字符串大小（限制为 6.5MB，对应约 5MB 原始图片）
        const MAX_BASE64_SIZE = 6.5 * 1024 * 1024; // 6.5MB
        if (compressedBase64.length > MAX_BASE64_SIZE) {
            showUserMessage('图片太大，请选择更小的图片（建议不超过 5MB）', 'error');
            return;
        }
        
        avatarBase64 = compressedBase64;
        updateAvatarPreview(avatarBase64);
        showUserMessage('图片处理完成', 'success');
    } catch (error) {
        console.error('图片处理错误:', error);
        showUserMessage('图片处理失败，请重试', 'error');
    }
}

// 更新头像预览
function updateAvatarPreview(imageSrc) {
    const avatarImage = document.getElementById('avatarImage');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');

    if (avatarImage && imageSrc) {
        avatarImage.src = imageSrc;
    }

    if (imageSrc) {
        showElementAs(avatarImage, 'block');
        hideElement(avatarPlaceholder);
        showElementAs(removeAvatarBtn, 'inline-flex');
    } else {
        hideElement(avatarImage);
        showElementAs(avatarPlaceholder, 'flex');
        hideElement(removeAvatarBtn);
    }
}

// 移除头像
function removeAvatar() {
    avatarBase64 = null;
    updateAvatarPreview(null);
    const avatarInput = document.getElementById('avatarInput');
    if (avatarInput) {
        avatarInput.value = '';
    }
}

// ==================== 数据验证函数 ====================

// 验证用户数据格式
function validateUserData(data, isEdit = false) {
    const errors = [];
    
    // 验证用户名
    if (!data.username || data.username.trim().length === 0) {
        errors.push({ field: 'userUsername', message: '用户名不能为空' });
    } else if (data.username.trim().length > 26) {
        errors.push({ field: 'userUsername', message: '用户名长度不能超过26个字符' });
    }
    
    // 验证邮箱
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email.trim())) {
        errors.push({ field: 'userEmail', message: '请输入有效的邮箱地址' });
    }
    
    // 验证密码（添加用户时必填）
    if (!isEdit && (!data.password || data.password.length < 6)) {
        errors.push({ field: 'userPassword', message: '密码长度至少6个字符' });
    }
    
    // 验证密码（编辑用户时如果填写了密码）
    if (isEdit && data.password && data.password.length < 6) {
        errors.push({ field: 'userPassword', message: '密码长度至少6个字符' });
    }
    
    // 验证密码确认（如果填写了密码）
    if (data.password && data.password.length > 0) {
        if (!data.passwordConfirm) {
            errors.push({ field: 'userPasswordConfirm', message: '请确认密码' });
        } else if (data.password !== data.passwordConfirm) {
            errors.push({ field: 'userPasswordConfirm', message: '两次输入的密码不一致' });
        }
    }
    
    // 验证手机号（可选，如果填写则验证格式）
    if (data.phone && data.phone.trim()) {
        const phoneRegex = /^1[3-9]\d{9}$/;
        if (!phoneRegex.test(data.phone.trim())) {
            errors.push({ field: 'userPhone', message: '请输入有效的手机号码' });
        }
    }
    
    return errors;
}

// 格式化用户数据摘要
function formatUserDataSummary(data, isEdit = false) {
    const statusText = data.status === 'active' ? '正常' : '禁用';
    const phoneText = data.phone && data.phone.trim() ? data.phone.trim() : '未填写';
    
    let summary = `确定要${isEdit ? '保存' : '添加'}以下用户信息吗？\n\n`;
    summary += `用户名: ${data.username}\n`;
    summary += `邮箱: ${data.email}\n`;
    summary += `手机号: ${phoneText}\n`;
    summary += `状态: ${statusText}\n`;
    
    // 性别显示
    const genderMap = {
        'male': '男',
        'female': '女',
        'other': '其他',
        'unknown': '未知'
    };
    const genderText = genderMap[data.gender] || '未知';
    summary += `性别: ${genderText}`;
    
    // 编辑页面时，如果修改了头像，显示提示
    if (isEdit && avatarBase64 !== null && avatarBase64 !== originalAvatarBase64) {
        summary += `\n头像: 已更新`;
    }
    
    return summary;
}

async function handleSaveUser(event) {
    event.preventDefault();
    
    const username = document.getElementById('userUsername').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const phone = document.getElementById('userPhone').value.trim();
    const password = document.getElementById('userPassword').value;
    const passwordConfirm = document.getElementById('userPasswordConfirm') ? document.getElementById('userPasswordConfirm').value : '';
    const status = document.getElementById('userStatus').value;
    const gender = document.getElementById('userGender') ? document.getElementById('userGender').value : 'unknown';

    // 数据验证
    const userData = { username, email, phone, password, passwordConfirm, status, gender };
    const validationErrors = validateUserData(userData, false);
    
    if (validationErrors.length > 0) {
        // 显示第一个错误
        showUserMessage(validationErrors[0].message, 'error');
        // 高亮错误字段
        const errorField = document.getElementById(validationErrors[0].field);
        if (errorField) {
            errorField.focus();
            errorField.classList.add('input-error-highlight');
            setTimeout(() => {
                errorField.classList.remove('input-error-highlight');
            }, 3000);
        }
        return;
    }

    // 显示确认弹窗（带数据摘要）
    const summary = formatUserDataSummary(userData, false);
    const confirmed = await showConfirmDialog({
        title: '确认保存',
        message: summary,
        confirmText: '确认保存',
        cancelText: '取消',
        confirmType: 'primary'
    });

    if (!confirmed) {
        showUserMessage('已取消保存', 'info');
        return;
    }

    try {
        const saveData = { username, email, phone, password, status, gender };
        if (avatarBase64) {
            saveData.avatar = avatarBase64;
        }
        
        const response = await createUserAPI(saveData);
        if (response && response.success) {
            // 保存成功后，从数据库重新获取数据验证
            try {
                const verifyResponse = await getUserDetailAPI(response.data?.id);
                if (verifyResponse && verifyResponse.success) {
                    console.log('数据验证成功:', verifyResponse.data);
                }
            } catch (verifyError) {
                console.warn('数据验证失败:', verifyError);
            }
            
            showUserMessage('用户添加成功', 'success');
            setTimeout(() => {
                window.location.href = 'users.html';
            }, 1000);
        } else {
            showUserMessage(response?.message || '用户添加失败', 'error');
        }
    } catch (error) {
        console.error('保存用户错误:', error);
        
        // 增强错误处理
        let errorMessage = '操作失败，请重试';
        if (error.message) {
            errorMessage = error.message;
        } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
            errorMessage = '网络连接失败，请检查网络后重试';
        }
        
        showUserMessage(errorMessage, 'error');
    }
}

// ==================== 编辑用户页面 ====================

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 实时字段验证（带防抖和异步用户名检查）
const validateFieldDebounced = debounce(async function validateField(fieldId, value, fieldType) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(fieldId + '-error');
    
    if (!field || !errorEl) return;
    
    // 移除之前的错误/成功状态
    field.classList.remove('error', 'success');
    errorEl.classList.remove('show');
    errorEl.textContent = '';
    
    // 如果字段为空且不是必填字段，不验证
    if (!value && fieldType !== 'username' && fieldType !== 'email') {
        return;
    }
    
    let isValid = true;
    let errorMessage = '';
    
    switch (fieldType) {
        case 'username':
            if (!value || value.trim().length === 0) {
                isValid = false;
                errorMessage = '用户名不能为空';
            } else if (value.trim().length > 26) {
                isValid = false;
                errorMessage = '用户名长度不能超过26个字符';
            } else {
                // 异步检查用户名唯一性
                field.classList.add('checking');
                errorEl.textContent = '检查中...';
                errorEl.classList.add('show');
                
                try {
                    const userId = document.getElementById('userId')?.value || null;
                    const response = await checkUsernameAvailabilityAPI(value.trim(), userId);
                    
                    if (response && response.success) {
                        if (response.available) {
                            isValid = true;
                            field.classList.remove('checking');
                            field.classList.add('success');
                            errorEl.classList.remove('show');
                            errorEl.textContent = '';
                        } else {
                            isValid = false;
                            errorMessage = response.message || '用户名已被使用';
                            field.classList.remove('checking');
                            field.classList.add('error');
                            errorEl.textContent = errorMessage;
                            errorEl.classList.add('show');
                        }
                    } else {
                        isValid = false;
                        errorMessage = response?.message || '检查用户名时发生错误';
                        field.classList.remove('checking');
                        field.classList.add('error');
                        errorEl.textContent = errorMessage;
                        errorEl.classList.add('show');
                    }
                } catch (error) {
                    console.error('检查用户名唯一性错误:', error);
                    isValid = false;
                    errorMessage = '网络错误，请稍后重试';
                    field.classList.remove('checking');
                    field.classList.add('error');
                    errorEl.textContent = errorMessage;
                    errorEl.classList.add('show');
                }
                return; // 异步验证，直接返回
            }
            break;
        case 'email':
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!value || !emailRegex.test(value.trim())) {
                isValid = false;
                errorMessage = '请输入有效的邮箱地址';
            }
            break;
        case 'phone':
            if (value && value.trim()) {
                const phoneRegex = /^1[3-9]\d{9}$/;
                if (!phoneRegex.test(value.trim())) {
                    isValid = false;
                    errorMessage = '请输入有效的11位手机号';
                }
            }
            break;
        case 'password':
            if (value && value.length < 6) {
                isValid = false;
                errorMessage = '密码长度至少6位';
            }
            break;
    }
    
    if (!isValid) {
        field.classList.add('error');
        errorEl.textContent = errorMessage;
        errorEl.classList.add('show');
    } else if (value && fieldType !== 'username') {
        // 用户名验证是异步的，不在这里设置成功状态
        field.classList.add('success');
    }
}, 300); // 300ms 防抖延迟

// 导出验证函数（保持向后兼容）
function validateField(fieldId, value, fieldType) {
    validateFieldDebounced(fieldId, value, fieldType);
}

// 切换密码显示/隐藏
function togglePasswordVisibility(fieldId) {
    const field = document.getElementById(fieldId);
    const toggleIcon = field?.parentElement?.querySelector('.password-toggle-icon');
    
    if (!field || !toggleIcon) return;
    
    const eyeOpen = toggleIcon.querySelector('.eye-open');
    const eyeClosed = toggleIcon.querySelector('.eye-closed');
    
    if (!eyeOpen || !eyeClosed) return;
    
    if (field.type === 'password') {
        field.type = 'text';
        hideElement(eyeOpen);
        showElementAs(eyeClosed, 'block');
    } else {
        field.type = 'password';
        showElementAs(eyeOpen, 'block');
        hideElement(eyeClosed);
    }
}

// 验证密码确认
function validatePasswordConfirm() {
    const password = document.getElementById('userPassword')?.value || '';
    const passwordConfirm = document.getElementById('userPasswordConfirm')?.value || '';
    const errorEl = document.getElementById('userPasswordConfirm-error');
    const confirmField = document.getElementById('userPasswordConfirm');
    
    if (!errorEl || !confirmField) return;
    
    // 移除之前的错误/成功状态
    confirmField.classList.remove('error', 'success');
    errorEl.classList.remove('show');
    errorEl.textContent = '';
    
    // 如果密码确认为空，不显示错误（除非密码已填写）
    if (!passwordConfirm && !password) {
        return;
    }
    
    // 如果密码已填写但确认密码为空
    if (password && !passwordConfirm) {
        confirmField.classList.add('error');
        errorEl.textContent = '请确认密码';
        errorEl.classList.add('show');
        return;
    }
    
    // 如果密码和确认密码不一致
    if (password && passwordConfirm && password !== passwordConfirm) {
        confirmField.classList.add('error');
        errorEl.textContent = '两次输入的密码不一致';
        errorEl.classList.add('show');
        return;
    }
    
    // 如果密码和确认密码一致
    if (password && passwordConfirm && password === passwordConfirm) {
        confirmField.classList.add('success');
        errorEl.classList.remove('show');
        errorEl.textContent = '';
    }
}

// 计算密码强度
function calculatePasswordStrength(password) {
    if (!password || password.length === 0) {
        return { strength: 0, level: 'none', suggestions: [] };
    }
    
    let score = 0;
    const suggestions = [];
    
    // 长度检查
    if (password.length >= 8) {
        score += 2;
    } else if (password.length >= 6) {
        score += 1;
        suggestions.push('密码长度建议至少8位');
    } else {
        suggestions.push('密码长度建议至少6位');
    }
    
    // 包含小写字母
    if (/[a-z]/.test(password)) {
        score += 1;
    } else {
        suggestions.push('建议包含小写字母');
    }
    
    // 包含大写字母
    if (/[A-Z]/.test(password)) {
        score += 1;
    } else {
        suggestions.push('建议包含大写字母');
    }
    
    // 包含数字
    if (/[0-9]/.test(password)) {
        score += 1;
    } else {
        suggestions.push('建议包含数字');
    }
    
    // 包含特殊字符
    if (/[^a-zA-Z0-9]/.test(password)) {
        score += 1;
    } else {
        suggestions.push('建议包含特殊字符（如 !@#$%^&*）');
    }
    
    // 确定强度等级
    let level, strength;
    if (score <= 2) {
        level = 'weak';
        strength = 33;
    } else if (score <= 4) {
        level = 'medium';
        strength = 66;
    } else {
        level = 'strong';
        strength = 100;
    }
    
    return { strength, level, suggestions: suggestions.slice(0, 3) }; // 最多显示3条建议
}

// 更新密码强度指示器
function updatePasswordStrength(password) {
    const indicator = document.getElementById('passwordStrengthIndicator');
    const fill = document.getElementById('passwordStrengthFill');
    const text = document.getElementById('passwordStrengthText');
    const suggestions = document.getElementById('passwordStrengthSuggestions');
    
    if (!indicator || !fill || !text || !suggestions) return;
    
    if (!password || password.length === 0) {
        hideElement(indicator);
        return;
    }

    showElementAs(indicator, 'block');
    const result = calculatePasswordStrength(password);
    
    // 更新进度条
    fill.style.width = result.strength + '%';
    fill.className = 'password-strength-fill ' + result.level;
    
    // 更新文本
    const levelText = {
        'none': '',
        'weak': '弱',
        'medium': '中',
        'strong': '强'
    };
    text.textContent = levelText[result.level] || '';
    text.className = 'password-strength-text ' + result.level;
    
    // 更新建议
    if (result.suggestions.length > 0 && result.level !== 'strong') {
        suggestions.innerHTML = '<div class="suggestions-title">建议：</div>' +
            result.suggestions.map(s => `<div class="suggestion-item">• ${s}</div>`).join('');
        showElementAs(suggestions, 'block');
    } else {
        hideElement(suggestions);
    }
}

// 草稿保存和恢复
const DRAFT_KEY_PREFIX = 'edit_user_draft_';
let draftSaveInterval = null;

// 获取草稿键
function getDraftKey(userId) {
    return DRAFT_KEY_PREFIX + userId;
}

// 保存草稿
function saveDraft(userId) {
    try {
        const formData = {
            username: document.getElementById('userUsername')?.value || '',
            email: document.getElementById('userEmail')?.value || '',
            phone: document.getElementById('userPhone')?.value || '',
            status: document.getElementById('userStatus')?.value || 'active',
            gender: document.getElementById('userGender')?.value || 'unknown',
            password: document.getElementById('userPassword')?.value || '',
            passwordConfirm: document.getElementById('userPasswordConfirm')?.value || '',
            avatar: avatarBase64 || null,
            timestamp: Date.now()
        };
        
        localStorage.setItem(getDraftKey(userId), JSON.stringify(formData));
        console.log('草稿已保存');
    } catch (error) {
        console.error('保存草稿失败:', error);
    }
}

// 加载草稿
function loadDraft(userId) {
    try {
        const draftData = localStorage.getItem(getDraftKey(userId));
        if (!draftData) return null;
        
        return JSON.parse(draftData);
    } catch (error) {
        console.error('加载草稿失败:', error);
        return null;
    }
}

// 清除草稿
function clearDraft(userId) {
    try {
        localStorage.removeItem(getDraftKey(userId));
        console.log('草稿已清除');
    } catch (error) {
        console.error('清除草稿失败:', error);
    }
}

// 启动自动保存草稿
function startAutoSaveDraft(userId) {
    // 清除之前的定时器
    if (draftSaveInterval) {
        clearInterval(draftSaveInterval);
    }
    
    // 每30秒自动保存一次
    draftSaveInterval = setInterval(() => {
        saveDraft(userId);
    }, 30000); // 30秒
    
    // 监听表单字段变化
    const formFields = ['userUsername', 'userEmail', 'userPhone', 'userStatus', 'userGender', 'userPassword', 'userPasswordConfirm'];
    formFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('input', () => saveDraft(userId));
            field.addEventListener('change', () => saveDraft(userId));
        }
    });
    
    // 监听头像变化
    const avatarInput = document.getElementById('avatarInput');
    if (avatarInput) {
        avatarInput.addEventListener('change', () => saveDraft(userId));
    }
}

// 停止自动保存草稿
function stopAutoSaveDraft() {
    if (draftSaveInterval) {
        clearInterval(draftSaveInterval);
        draftSaveInterval = null;
    }
}

// 恢复草稿
function restoreDraft(userId, draftData) {
    if (!draftData) return;
    
    try {
        document.getElementById('userUsername').value = draftData.username || '';
        document.getElementById('userEmail').value = draftData.email || '';
        document.getElementById('userPhone').value = draftData.phone || '';
        document.getElementById('userStatus').value = draftData.status || 'active';
        document.getElementById('userGender').value = draftData.gender || 'unknown';
        document.getElementById('userPassword').value = draftData.password || '';
        const passwordConfirmEl = document.getElementById('userPasswordConfirm');
        if (passwordConfirmEl) {
            passwordConfirmEl.value = draftData.passwordConfirm || '';
        }
        
        if (draftData.avatar) {
            avatarBase64 = draftData.avatar;
            updateAvatarPreview(draftData.avatar);
        }
        
        console.log('草稿已恢复');
    } catch (error) {
        console.error('恢复草稿失败:', error);
    }
}

async function initEditUserPage() {
    // 更新管理员名称
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 从 URL 获取用户 ID
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id');

    if (!userId) {
        showUserMessage('用户 ID 不存在', 'error');
        setTimeout(() => {
            window.location.href = 'users.html';
        }, 2000);
        return;
    }

    // 检查是否有草稿
    const draftData = loadDraft(userId);
    if (draftData) {
        const draftAge = Date.now() - draftData.timestamp;
        const draftAgeHours = draftAge / (1000 * 60 * 60);
        
        // 如果草稿超过24小时，不提示恢复
        if (draftAgeHours < 24) {
            const confirmed = await showConfirmDialog({
                title: '发现草稿',
                message: `检测到未保存的草稿（${Math.round(draftAgeHours * 10) / 10}小时前），是否恢复？`,
                confirmText: '恢复草稿',
                cancelText: '忽略',
                confirmType: 'primary'
            });
            
            if (confirmed) {
                // 先加载用户数据，然后恢复草稿
                // 这里我们会在数据加载后恢复草稿
                window.draftToRestore = draftData;
            } else {
                // 用户选择忽略，清除草稿
                clearDraft(userId);
            }
        } else {
            // 草稿过期，清除
            clearDraft(userId);
        }
    }

    // 显示加载骨架屏
    showFormSkeleton();

    // 加载用户数据
    try {
        const response = await getUserDetailAPI(userId);
        
        if (response && response.success && response.data) {
            const user = response.data;
            
            // 先隐藏骨架屏，恢复表单（必须在设置值之前）
            hideFormSkeleton();
            
            // 等待 DOM 更新完成
            await new Promise(resolve => setTimeout(resolve, 0));
            
            // 设置表单字段值
            const userIdEl = document.getElementById('userId');
            const usernameEl = document.getElementById('userUsername');
            const emailEl = document.getElementById('userEmail');
            const phoneEl = document.getElementById('userPhone');
            const passwordEl = document.getElementById('userPassword');
            const statusEl = document.getElementById('userStatus');
            const genderSelect = document.getElementById('userGender');
            
            if (userIdEl) userIdEl.value = user.id;
            if (usernameEl) usernameEl.value = user.username || '';
            if (emailEl) emailEl.value = user.email || '';
            if (phoneEl) phoneEl.value = user.phone || '';
            if (passwordEl) passwordEl.value = '';
            
            // 状态值映射：确保与数据库一致（active, inactive, banned）
            const statusValue = user.status || 'active';
            if (statusEl) statusEl.value = statusValue;
            
            // 性别字段
            const genderValue = user.gender || 'unknown';
            if (genderSelect) {
                genderSelect.value = genderValue;
            }
            
            // 加载头像
            if (user.avatar) {
                avatarBase64 = user.avatar;
                originalAvatarBase64 = user.avatar; // 保存原始头像用于检测更改
                updateAvatarPreview(user.avatar);
            } else {
                avatarBase64 = null;
                originalAvatarBase64 = null;
                updateAvatarPreview(null);
            }
            
            // 恢复草稿（如果用户选择了恢复）
            if (window.draftToRestore) {
                restoreDraft(userId, window.draftToRestore);
                delete window.draftToRestore;
            }
            
            // 启动自动保存草稿
            startAutoSaveDraft(userId);
            
            // 设置字段帮助提示
            setupFieldHelp();
            
            // 添加键盘快捷键支持
            setupKeyboardShortcuts();
            
            // 重新绑定实时验证事件
            setupFieldValidation();
        } else {
            hideFormSkeleton();
            showUserMessage('获取用户信息失败', 'error');
            setTimeout(() => {
                window.location.href = 'users.html';
            }, 2000);
        }
    } catch (error) {
        console.error('获取用户详情错误:', error);
        hideFormSkeleton();
        showUserMessage(error.message || '获取用户信息失败', 'error');
        setTimeout(() => {
            window.location.href = 'users.html';
        }, 2000);
    }
}

// 设置字段验证事件
function setupFieldValidation() {
    const usernameField = document.getElementById('userUsername');
    const emailField = document.getElementById('userEmail');
    const phoneField = document.getElementById('userPhone');
    const passwordField = document.getElementById('userPassword');
    
    if (usernameField) {
        usernameField.addEventListener('blur', function() {
            validateField('userUsername', this.value, 'username');
        });
    }
    
    if (emailField) {
        emailField.addEventListener('blur', function() {
            validateField('userEmail', this.value, 'email');
        });
    }
    
    if (phoneField) {
        phoneField.addEventListener('blur', function() {
            validateField('userPhone', this.value, 'phone');
        });
    }
    
    if (passwordField) {
        passwordField.addEventListener('blur', function() {
            if (this.value) {
                validateField('userPassword', this.value, 'password');
            }
        });
    }
}

async function handleUpdateUser(event) {
    event.preventDefault();
    
    // 禁用提交按钮，显示加载状态
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (!submitBtn) return;
    
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    submitBtn.innerHTML = '<span>保存中...</span>';
    
    const id = document.getElementById('userId').value;
    const username = document.getElementById('userUsername').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const phone = document.getElementById('userPhone').value.trim();
    const password = document.getElementById('userPassword').value;
    const passwordConfirm = document.getElementById('userPasswordConfirm')?.value || '';
    const status = document.getElementById('userStatus').value;
    const gender = document.getElementById('userGender') ? document.getElementById('userGender').value : 'unknown';

    // 数据验证
    const userData = { username, email, phone, password, passwordConfirm, status, gender };
    const validationErrors = validateUserData(userData, true);
    
    if (validationErrors.length > 0) {
        // 恢复按钮状态
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove('loading');
            submitBtn.innerHTML = originalBtnText;
        }
        
        // 显示所有验证错误
        showValidationErrors(validationErrors);
        return;
    }

    // 显示确认弹窗（带数据摘要）
    const summary = formatUserDataSummary(userData, true);
    const confirmed = await showConfirmDialog({
        title: '确认保存',
        message: summary,
        confirmText: '确认保存',
        cancelText: '取消',
        confirmType: 'primary'
    });

    if (!confirmed) {
        showUserMessage('已取消保存', 'info');
        return;
    }

    // 网络错误重试机制
    let retryCount = 0;
    const maxRetries = 3;
    
    async function attemptUpdate() {
        try {
            const updates = { username, email, phone, status, gender };
            if (password) {
                updates.password = password;
            }
            // 如果选择了新头像或移除了头像，则更新头像
            if (avatarBase64 !== originalAvatarBase64) {
                updates.avatar = avatarBase64;
            }
            
            const response = await updateUserAPI(id, updates);
            
            // 恢复按钮状态
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.classList.remove('loading');
                submitBtn.innerHTML = originalBtnText;
            }
            
            if (response && response.success) {
                // 保存成功后，从数据库重新获取数据验证
                try {
                    const verifyResponse = await getUserDetailAPI(id);
                    if (verifyResponse && verifyResponse.success) {
                        console.log('数据验证成功:', verifyResponse.data);
                    }
                } catch (verifyError) {
                    console.warn('数据验证失败:', verifyError);
                }
                
                // 清除草稿并停止自动保存
                const userId = document.getElementById('userId')?.value;
                if (userId) {
                    clearDraft(userId);
                    stopAutoSaveDraft();
                }
                
                showUserMessage('用户更新成功', 'success');
                setTimeout(() => {
                    window.location.href = 'users.html';
                }, 1000);
            } else {
                showUserMessage(response?.message || '用户更新失败', 'error');
            }
        } catch (error) {
            console.error('更新用户错误:', error);
            
            // 判断是否为网络错误
            const isNetworkError = error.name === 'TypeError' && error.message.includes('fetch') ||
                                 error.message.includes('网络') ||
                                 error.message.includes('连接') ||
                                 error.message.includes('无法连接');
            
            if (isNetworkError && retryCount < maxRetries) {
                retryCount++;
                const retryDelay = retryCount * 1000; // 递增延迟：1s, 2s, 3s
                
                showUserMessage(`网络错误，${retryDelay / 1000}秒后自动重试 (${retryCount}/${maxRetries})...`, 'warning');
                
                // 更新按钮状态显示重试
                if (submitBtn) {
                    submitBtn.innerHTML = `<span>🔄</span> 重试中 (${retryCount}/${maxRetries})...`;
                }
                
                // 延迟后重试
                await new Promise(resolve => setTimeout(resolve, retryDelay));
                return await attemptUpdate();
            } else {
                // 恢复按钮状态
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.classList.remove('loading');
                    submitBtn.innerHTML = originalBtnText;
                }
                
                // 显示错误消息
                let errorMessage = '操作失败';
                if (error.message) {
                    errorMessage = error.message;
                } else if (isNetworkError) {
                    errorMessage = '网络连接失败，请检查网络后重试';
                }
                
                if (isNetworkError && retryCount >= maxRetries) {
                    errorMessage += ` (已重试 ${maxRetries} 次，请检查网络连接)`;
                }
                
                showUserMessage(errorMessage, 'error');
            }
        }
    }
    
    // 开始尝试更新
    await attemptUpdate();
}

// 显示表单骨架屏
function showFormSkeleton() {
    const formCard = document.getElementById('formCard');
    if (!formCard) return;
    
    // 保存原始表单HTML
    if (!formCard.dataset.originalHtml) {
        formCard.dataset.originalHtml = formCard.innerHTML;
    }
    
    formCard.innerHTML = `
        <div class="form-skeleton">
            <div class="skeleton-header">
                <div class="skeleton-line skeleton-title"></div>
                <div class="skeleton-line skeleton-subtitle"></div>
            </div>
            <div class="skeleton-avatar">
                <div class="skeleton-circle"></div>
            </div>
            <div class="skeleton-form">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
            </div>
        </div>
    `;
}

// 隐藏表单骨架屏
function hideFormSkeleton() {
    const formCard = document.getElementById('formCard');
    if (!formCard || !formCard.dataset.originalHtml) return;
    
    // 恢复原始表单HTML
    formCard.innerHTML = formCard.dataset.originalHtml;
    delete formCard.dataset.originalHtml;
}

// 设置字段帮助提示
function setupFieldHelp() {
    const helpIcons = document.querySelectorAll('.field-help');
    helpIcons.forEach(icon => {
        const helpText = icon.getAttribute('data-help');
        if (helpText) {
            // 检查是否已经添加了提示框
            if (icon.querySelector('.field-help-tooltip')) {
                return; // 已经初始化过，跳过
            }
            
            // 创建提示框
            const tooltip = document.createElement('div');
            tooltip.className = 'field-help-tooltip';
            tooltip.textContent = helpText;
            icon.appendChild(tooltip);
        }
    });
}

// 设置键盘快捷键
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl+S 或 Cmd+S 保存
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            const form = document.getElementById('userForm');
            if (form) {
                form.dispatchEvent(new Event('submit', { cancelable: true }));
            }
        }
        
        // Esc 取消并返回
        if (e.key === 'Escape') {
            if (confirm('确定要取消编辑吗？未保存的更改将丢失。')) {
                window.location.href = 'users.html';
            }
        }
    });
}

// 设置字段验证事件
function setupFieldValidation() {
    const usernameField = document.getElementById('userUsername');
    const emailField = document.getElementById('userEmail');
    const phoneField = document.getElementById('userPhone');
    const passwordField = document.getElementById('userPassword');
    
    if (usernameField && !usernameField.dataset.validationBound) {
        usernameField.addEventListener('blur', function() {
            validateField('userUsername', this.value, 'username');
        });
        usernameField.dataset.validationBound = 'true';
    }
    
    if (emailField && !emailField.dataset.validationBound) {
        emailField.addEventListener('blur', function() {
            validateField('userEmail', this.value, 'email');
        });
        emailField.dataset.validationBound = 'true';
    }
    
    if (phoneField && !phoneField.dataset.validationBound) {
        phoneField.addEventListener('blur', function() {
            validateField('userPhone', this.value, 'phone');
        });
        phoneField.dataset.validationBound = 'true';
    }
    
    if (passwordField && !passwordField.dataset.validationBound) {
        passwordField.addEventListener('blur', function() {
            if (this.value) {
                validateField('userPassword', this.value, 'password');
            }
        });
        passwordField.dataset.validationBound = 'true';
    }
}

// 显示所有验证错误
function showValidationErrors(errors) {
    // 清除之前的错误状态
    document.querySelectorAll('.form-group input, .form-group select').forEach(field => {
        field.classList.remove('error', 'error-highlight');
    });
    document.querySelectorAll('.field-error').forEach(errorEl => {
        errorEl.classList.remove('show');
        errorEl.textContent = '';
    });
    
    // 显示错误汇总区域
    const errorsSummary = document.getElementById('formErrorsSummary');
    const errorsList = document.getElementById('errorsList');
    
    if (errors.length > 1 && errorsSummary && errorsList) {
        errorsList.innerHTML = '';
        errors.forEach((error, index) => {
            const li = document.createElement('li');
            li.className = 'error-item';
            li.innerHTML = `<span class="error-number">${index + 1}.</span> <span class="error-message">${error.message}</span>`;
            li.onclick = () => {
                const field = document.getElementById(error.field);
                if (field) {
                    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    field.focus();
                    field.classList.add('error-highlight');
                    setTimeout(() => {
                        field.classList.remove('error-highlight');
                    }, 2000);
                }
            };
            errorsList.appendChild(li);
        });
        showElementAs(errorsSummary, 'block');
        errorsSummary.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
        hideElement(errorsSummary);
    }
    
    // 显示所有错误字段
    errors.forEach(error => {
        const field = document.getElementById(error.field);
        const errorEl = document.getElementById(error.field + '-error');
        
        if (field) {
            field.classList.add('error');
            if (errors.length === 1) {
                field.focus();
            }
        }
        
        if (errorEl) {
            errorEl.textContent = error.message;
            errorEl.classList.add('show');
        }
    });
    
    // 显示错误提示
    if (errors.length === 1) {
        showUserMessage(errors[0].message, 'error');
    } else if (errors.length > 1) {
        showUserMessage(`发现 ${errors.length} 个错误，请查看上方错误列表`, 'error');
    }
}

async function deleteUserConfirm(id) {
    // 显示确认弹窗
    const confirmed = await showConfirmDialog({
        title: '确认删除',
        message: '确定要删除这个用户吗？此操作不可恢复！',
        confirmText: '确认删除',
        cancelText: '取消',
        confirmType: 'danger'
    });

    if (!confirmed) {
        showUserMessage('已取消删除', 'info');
        return;
    }

    try {
        const response = await deleteUserAPI(id);
        if (response && response.success) {
            showUserMessage('用户删除成功', 'success');
            loadUsers();
        } else {
            showUserMessage(response?.message || '用户删除失败', 'error');
        }
    } catch (error) {
        console.error('删除用户错误:', error);
        showUserMessage(error.message || '删除用户失败，请重试', 'error');
    }
}

// ==================== 用户操作消息（已更新为使用 Toast）====================

/**
 * 显示用户操作消息（使用 Toast 通知）
 * @param {string} message - 消息内容
 * @param {string} type - 消息类型：'success', 'error', 'warning', 'info'
 */
function showUserMessage(message, type = 'info') {
    showToast(message, type);
}

// ==================== 商户管理 ====================

let currentMerchants = [];
let currentMerchantPage = 1;
let currentMerchantPagination = null; // 保存分页数据，避免重复请求 API
const merchantsPerPage = 10;

function initMerchantsPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 初始化下拉选择框
    initMerchantDropdowns();

    loadMerchants();
}

async function loadMerchants() {
    try {
        const searchKeyword = document.getElementById('merchantSearch')?.value.trim() || '';
        const statusFilter = document.getElementById('merchantStatusFilter')?.value || '';
        
        const response = await getMerchantsListAPI({
            page: currentMerchantPage,
            limit: merchantsPerPage,
            search: searchKeyword,
            status: statusFilter
        });

        if (response.success && response.data) {
            currentMerchants = response.data.merchants || [];
            // 保存分页数据，避免后续重复请求 API
            currentMerchantPagination = response.data.pagination || null;

            // 更新分页信息
            if (response.data.pagination) {
                const totalPages = response.data.pagination.totalPages || 1;
                if (currentMerchantPage > totalPages) {
                    currentMerchantPage = 1;
                    // 重新加载第一页
                    return loadMerchants();
                }
            }
            renderMerchants();
        } else {
            showToast('加载商户列表失败', 'error');
            currentMerchants = [];
            renderMerchants();
        }
    } catch (error) {
        console.error('加载商户列表错误:', error);
        showToast(error.message || '加载商户列表失败', 'error');
        currentMerchants = [];
        renderMerchants();
    }
}

function renderMerchants() {
    const tbody = document.getElementById('merchantsTableBody');
    if (!tbody) return;

    if (currentMerchants.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="u-table-empty">暂无商户数据</td></tr>';
        renderMerchantPagination(currentMerchantPagination);
        return;
    }

    tbody.innerHTML = currentMerchants.map(merchant => `
        <tr>
            <td>${merchant.id}</td>
            <td>${merchant.name || '-'}</td>
            <td>${merchant.contact || '-'}</td>
            <td>${merchant.phone || '-'}</td>
            <td>${merchant.email || '-'}</td>
            <td>${formatDate(merchant.createdAt)}</td>
            <td>
                <span class="status-badge status-${merchant.status || 'active'}">${merchant.status === 'active' ? '正常' : merchant.status === 'inactive' ? '禁用' : '封禁'}</span>
                ${merchant.rating !== undefined ? `<span class="u-merchant-rating">⭐ ${merchant.rating.toFixed(2)}</span>` : ''}
                ${merchant.followersCount !== undefined ? `<span class="u-merchant-followers">👥 ${merchant.followersCount}</span>` : ''}
            </td>
            <td>
                <div class="action-buttons">
                    <div class="dropdown-wrapper">
                        <button class="action-btn action-btn-edit dropdown-toggle" onclick="toggleMerchantDropdown(${merchant.id}, event)" id="dropdown-${merchant.id}">
                            管理 <span class="dropdown-arrow">▼</span>
                        </button>
                        <div class="dropdown-menu u-display-none" id="dropdown-menu-${merchant.id}">
                            <a href="merchant-account.html?id=${merchant.id}" class="dropdown-item">
                                <span>👤</span> 账户信息
                            </a>
                            <a href="merchant-info.html?id=${merchant.id}" class="dropdown-item">
                                <span>🏪</span> 店铺信息
                            </a>
                        </div>
                    </div>
                    <button class="action-btn action-btn-delete" onclick="deleteMerchantConfirm(${merchant.id})">删除</button>
                </div>
            </td>
        </tr>
    `).join('');

    renderMerchantPagination(currentMerchantPagination);
}

/**
 * 渲染商户分页组件
 * @param {Object|null} paginationData - 可选的分页数据，如果传入则直接使用，避免重复请求 API
 */
function renderMerchantPagination(paginationData = null) {
    const paginationEl = document.getElementById('merchantPagination');
    if (!paginationEl) return;

    // 如果传入了分页数据，直接使用；否则尝试使用缓存的数据
    let totalPages = 1;

    if (paginationData) {
        totalPages = paginationData.totalPages || 1;
    } else if (currentMerchantPagination) {
        totalPages = currentMerchantPagination.totalPages || 1;
    }

    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }

    let html = '';
    html += `<button onclick="goToMerchantPage(${currentMerchantPage - 1})" ${currentMerchantPage === 1 ? 'disabled' : ''}>上一页</button>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentMerchantPage - 2 && i <= currentMerchantPage + 2)) {
            html += `<button class="${i === currentMerchantPage ? 'active' : ''}" onclick="goToMerchantPage(${i})">${i}</button>`;
        } else if (i === currentMerchantPage - 3 || i === currentMerchantPage + 3) {
            html += `<span>...</span>`;
        }
    }

    html += `<button onclick="goToMerchantPage(${currentMerchantPage + 1})" ${currentMerchantPage === totalPages ? 'disabled' : ''}>下一页</button>`;
    paginationEl.innerHTML = html;
}

function goToMerchantPage(page) {
    if (page < 1) return;
    currentMerchantPage = page;
    loadMerchants();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleMerchantSearch(event) {
    if (event.key === 'Enter') {
        performMerchantSearch();
    }
}

function performMerchantSearch() {
    currentMerchantPage = 1;
    loadMerchants();
}

function applyMerchantFilters() {
    currentMerchantPage = 1;
    loadMerchants();
}

// ==================== 添加商户页面 ====================

function initAddMerchantPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }
}

async function handleSaveMerchant(event) {
    event.preventDefault();

    const name = document.getElementById('merchantName').value.trim();
    const contact = document.getElementById('merchantContact').value.trim();
    const phone = document.getElementById('merchantPhone').value.trim();
    const email = document.getElementById('merchantEmail').value.trim();
    const addressData = getAddressData('merchant');
    const username = document.getElementById('merchantUsername').value.trim();
    const password = document.getElementById('merchantPassword').value;
    const status = document.getElementById('merchantStatus').value;

    if (!name || !phone || !email || !username) {
        showToast('请填写必填项', 'error');
        return;
    }

    if (!password) {
        showToast('请设置密码', 'error');
        return;
    }

    // 验证地址必填
    if (!addressData.province || !addressData.city || !addressData.district) {
        showToast('请选择完整的省/市/县', 'error');
        return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳</span> 保存中...';

    try {
        const merchantData = { name, contact, phone, email, addressData, username, password, status };
        const response = await createMerchantAPI(merchantData);
        
        if (response.success) {
            showToast('商户添加成功', 'success');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 1000);
        } else {
            showToast(response.message || '商户添加失败', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    } catch (error) {
        console.error('保存商户错误:', error);
        showToast(error.message || '保存商户失败', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// ==================== 编辑商户页面 ====================

async function initEditMerchantPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 从 URL 获取商户 ID
    const urlParams = new URLSearchParams(window.location.search);
    const merchantId = urlParams.get('id');

    if (!merchantId) {
        showToast('商户 ID 不存在', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
        return;
    }

    // 加载商户数据
    try {
        const response = await getMerchantDetailAPI(merchantId);

        if (response && response.success && response.data) {
            const merchant = response.data;

            document.getElementById('merchantId').value = merchant.id;
            document.getElementById('merchantName').value = merchant.name || '';
            document.getElementById('merchantContact').value = merchant.contact || '';
            document.getElementById('merchantPhone').value = merchant.phone || '';
            document.getElementById('merchantEmail').value = merchant.email || '';
            document.getElementById('merchantUsername').value = merchant.username || '';
            document.getElementById('merchantPassword').value = '';
            document.getElementById('merchantStatus').value = merchant.status || 'active';

            // 设置地址选择器的值
            const address = merchant.address || {};
            setAddressSelector('merchant', {
                provinceCode: address.provinceCode || '',
                cityCode: address.cityCode || '',
                districtCode: address.districtCode || '',
                detail: address.detail || ''
            });
        } else {
            showToast('获取商户信息失败', 'error');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 2000);
        }
    } catch (error) {
        console.error('加载商户信息错误:', error);
        showToast(error.message || '加载商户信息失败', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
    }
}

async function handleUpdateMerchant(event) {
    event.preventDefault();

    const id = document.getElementById('merchantId').value;
    const name = document.getElementById('merchantName').value.trim();
    const contact = document.getElementById('merchantContact').value.trim();
    const phone = document.getElementById('merchantPhone').value.trim();
    const email = document.getElementById('merchantEmail').value.trim();
    const addressData = getAddressData('merchant');
    const username = document.getElementById('merchantUsername').value.trim();
    const password = document.getElementById('merchantPassword').value;
    const status = document.getElementById('merchantStatus').value;

    if (!name || !phone || !email || !username) {
        showToast('请填写必填项', 'error');
        return;
    }

    // 验证地址必填
    if (!addressData.province || !addressData.city || !addressData.district) {
        showToast('请选择完整的省/市/县', 'error');
        return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳</span> 保存中...';

    try {
        const merchantData = { name, contact, phone, email, addressData, username, status };
        if (password) {
            merchantData.password = password;
        }

        const response = await updateMerchantAPI(id, merchantData);
        
        if (response.success) {
            showToast('商户更新成功', 'success');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 1000);
        } else {
            showToast(response.message || '商户更新失败', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    } catch (error) {
        console.error('更新商户错误:', error);
        showToast(error.message || '更新商户失败', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// 切换商户管理下拉框
function toggleMerchantDropdown(merchantId, event) {
    if (event) {
        event.stopPropagation();
    }
    
    const dropdownMenu = document.getElementById(`dropdown-menu-${merchantId}`);
    const dropdownToggle = document.getElementById(`dropdown-${merchantId}`);
    const allDropdowns = document.querySelectorAll('.dropdown-menu');
    const allToggles = document.querySelectorAll('.dropdown-toggle');
    
    // 关闭其他所有下拉框
    allDropdowns.forEach(menu => {
        if (menu.id !== `dropdown-menu-${merchantId}`) {
            menu.classList.remove('is-open');
        }
    });
    
    // 移除其他按钮的 active 状态
    allToggles.forEach(toggle => {
        if (toggle.id !== `dropdown-${merchantId}`) {
            toggle.classList.remove('active');
        }
    });
    
    // 切换当前下拉框
    if (dropdownMenu) {
        const isVisible = dropdownMenu.classList.contains('is-open');
        dropdownMenu.classList.toggle('is-open', !isVisible);

        if (dropdownToggle) {
            dropdownToggle.classList.toggle('active', !isVisible);
        }
    }
}

// 点击外部关闭下拉框
document.addEventListener('click', function(event) {
    if (!event.target.closest('.dropdown-wrapper')) {
        const allDropdowns = document.querySelectorAll('.dropdown-menu');
        const allToggles = document.querySelectorAll('.dropdown-toggle');
        
        allDropdowns.forEach(menu => {
            menu.classList.remove('is-open');
        });
        
        allToggles.forEach(toggle => {
            toggle.classList.remove('active');
        });
    }
});

async function deleteMerchantConfirm(id) {
    await showConfirmDialog({
        title: '确认删除',
        message: '确定要删除这个商户吗？此操作不可恢复。',
        confirmText: '删除',
        confirmType: 'danger',
        onConfirm: async () => {
            try {
                const response = await deleteMerchantAPI(id);
                if (response.success) {
                    showToast('商户删除成功', 'success');
                    loadMerchants();
                } else {
                    showToast(response.message || '商户删除失败', 'error');
                }
            } catch (error) {
                console.error('删除商户错误:', error);
                showToast(error.message || '商户删除失败', 'error');
            }
        }
    });
}

// ==================== 商户账户管理页面 ====================

let merchantAvatarBase64 = null;

async function initMerchantAccountPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 从 URL 获取商户 ID
    const urlParams = new URLSearchParams(window.location.search);
    const merchantId = urlParams.get('id');

    if (!merchantId) {
        showToast('商户 ID 不存在', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
        return;
    }

    // 加载商户数据
    try {
        const response = await getMerchantDetailAPI(merchantId);
        
        if (response && response.success && response.data) {
            const merchant = response.data;
            
            document.getElementById('merchantId').value = merchant.id;
            document.getElementById('merchantUsername').value = merchant.account?.username || merchant.username || '';
            document.getElementById('merchantEmail').value = merchant.account?.email || merchant.email || '';
            document.getElementById('merchantPassword').value = '';
            
            // 加载头像
            if (merchant.account?.avatar || merchant.avatar) {
                merchantAvatarBase64 = merchant.account?.avatar || merchant.avatar;
                updateMerchantAvatarPreview(merchantAvatarBase64);
            } else {
                merchantAvatarBase64 = null;
                updateMerchantAvatarPreview(null);
            }
        } else {
            showToast('获取商户信息失败', 'error');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 2000);
        }
    } catch (error) {
        console.error('加载商户信息错误:', error);
        showToast(error.message || '加载商户信息失败', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
    }
}

function handleMerchantAvatarSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    // 检查文件大小（2MB）
    if (file.size > 2 * 1024 * 1024) {
        showToast('图片大小不能超过 2MB', 'error');
        return;
    }

    // 检查文件类型
    if (!file.type.startsWith('image/')) {
        showToast('请选择图片文件', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        merchantAvatarBase64 = e.target.result;
        updateMerchantAvatarPreview(merchantAvatarBase64);
    };
    reader.readAsDataURL(file);
}

function updateMerchantAvatarPreview(base64) {
    const avatarImage = document.getElementById('avatarImage');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    const removeBtn = document.getElementById('removeAvatarBtn');

    if (base64) {
        if (avatarImage) {
            avatarImage.src = base64;
        }
        showElementAs(avatarImage, 'block');
        hideElement(avatarPlaceholder);
        showElementAs(removeBtn, 'inline-flex');
    } else {
        hideElement(avatarImage);
        showElementAs(avatarPlaceholder, 'block');
        hideElement(removeBtn);
    }
}

function removeMerchantAvatar() {
    merchantAvatarBase64 = null;
    updateMerchantAvatarPreview(null);
    const avatarInput = document.getElementById('avatarInput');
    if (avatarInput) {
        avatarInput.value = '';
    }
}

async function handleUpdateMerchantAccount(event) {
    event.preventDefault();
    
    const id = document.getElementById('merchantId').value;
    const username = document.getElementById('merchantUsername').value.trim();
    const email = document.getElementById('merchantEmail').value.trim();
    const password = document.getElementById('merchantPassword').value;

    if (!username || !email) {
        showToast('请填写必填项', 'error');
        return;
    }

    if (password && password.length < 6) {
        showToast('密码长度至少6位', 'error');
        return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳</span> 保存中...';

    try {
        const accountData = { username, email };
        if (password) {
            accountData.password = password;
        }
        if (merchantAvatarBase64 !== null) {
            accountData.avatar = merchantAvatarBase64;
        }
        
        const response = await updateMerchantAccountAPI(id, accountData);
        
        if (response.success) {
            showToast('商户账户信息更新成功', 'success');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 1000);
        } else {
            showToast(response.message || '商户账户信息更新失败', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    } catch (error) {
        console.error('更新商户账户信息错误:', error);
        showToast(error.message || '更新商户账户信息失败', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// ==================== 商户基本信息管理页面 ====================

async function initMerchantInfoPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 从 URL 获取商户 ID
    const urlParams = new URLSearchParams(window.location.search);
    const merchantId = urlParams.get('id');

    if (!merchantId) {
        showToast('商户 ID 不存在', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
        return;
    }

    // 加载商户数据
    try {
        const response = await getMerchantDetailAPI(merchantId);

        if (response && response.success && response.data) {
            const merchant = response.data;

            document.getElementById('merchantId').value = merchant.id;
            document.getElementById('shopName').value = merchant.info?.shopName || merchant.name || '';
            document.getElementById('contactName').value = merchant.info?.contactName || merchant.contact || '';
            document.getElementById('contactPhone').value = merchant.info?.contactPhone || '';
            document.getElementById('contactEmail').value = merchant.info?.contactEmail || '';
            document.getElementById('phone').value = merchant.info?.phone || merchant.phone || '';
            document.getElementById('rating').value = merchant.info?.rating || merchant.rating || 0.00;
            document.getElementById('followersCount').value = merchant.info?.followersCount || merchant.followersCount || 0;

            // 设置地址选择器的值
            const address = merchant.info?.address || merchant.address || {};
            setAddressSelector('shop', {
                provinceCode: address.provinceCode || '',
                cityCode: address.cityCode || '',
                districtCode: address.districtCode || '',
                detail: address.detail || ''
            });
        } else {
            showToast('获取商户信息失败', 'error');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 2000);
        }
    } catch (error) {
        console.error('加载商户信息错误:', error);
        showToast(error.message || '加载商户信息失败', 'error');
        setTimeout(() => {
            window.location.href = 'merchants.html';
        }, 2000);
    }
}

async function handleUpdateMerchantInfo(event) {
    event.preventDefault();

    const id = document.getElementById('merchantId').value;
    const shopName = document.getElementById('shopName').value.trim();
    const contactName = document.getElementById('contactName').value.trim();
    const contactPhone = document.getElementById('contactPhone').value.trim();
    const contactEmail = document.getElementById('contactEmail').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const addressData = getAddressData('shop');
    const rating = parseFloat(document.getElementById('rating').value) || 0.00;
    const followersCount = parseInt(document.getElementById('followersCount').value) || 0;

    if (!shopName) {
        showToast('请填写店铺名称', 'error');
        return;
    }

    if (rating < 0 || rating > 5) {
        showToast('评分必须在0.00到5.00之间', 'error');
        return;
    }

    if (followersCount < 0) {
        showToast('粉丝量必须是非负整数', 'error');
        return;
    }

    // 验证地址必填
    if (!addressData.province || !addressData.city || !addressData.district) {
        showToast('请选择完整的省/市/县', 'error');
        return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳</span> 保存中...';

    try {
        const infoData = {
            shopName,
            contactName: contactName || null,
            contactPhone: contactPhone || null,
            contactEmail: contactEmail || null,
            phone: phone || null,
            addressData: addressData,
            rating,
            followersCount
        };

        const response = await updateMerchantInfoAPI(id, infoData);
        
        if (response.success) {
            showToast('商户基本信息更新成功', 'success');
            setTimeout(() => {
                window.location.href = 'merchants.html';
            }, 1000);
        } else {
            showToast(response.message || '商户基本信息更新失败', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    } catch (error) {
        console.error('更新商户基本信息错误:', error);
        showToast(error.message || '更新商户基本信息失败', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// ==================== 商品管理（后端API版） ====================

let currentProducts = [];
let currentProductPage = 1;
const productsPerPage = 10;

async function initProductsPage() {
    const admin = getCurrentAdmin();
    if (admin) {
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = admin.name || admin.username;
    }

    // 检查URL参数，是否需要按分类筛选
    const urlParams = new URLSearchParams(window.location.search);
    const categoryId = urlParams.get('category');

    // 加载商户选项（使用API）
    await loadMerchantOptions();
    // 加载分类选项（使用API）
    const categories = await loadCategoryOptions();

    // 如果URL中有分类参数，自动设置分类筛选
    if (categoryId) {
        productState.filters.category = categoryId;
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.value = categoryId;
        }

        // 获取该分类的父分类ID，显示返回按钮
        const backBtn = document.getElementById('backToCategoryBtn');
        if (backBtn) {
            // 查找该分类的父分类ID
            let parentId = null;
            const findParent = (cats, targetId) => {
                for (const cat of cats) {
                    if (cat.children) {
                        for (const child of cat.children) {
                            if (child.id == targetId) {
                                return cat.id;
                            }
                        }
                        const found = findParent(cat.children, targetId);
                        if (found) return found;
                    }
                }
                return null;
            };
            parentId = findParent(categories, categoryId);

            if (parentId) {
                backBtn.href = `child-categories.html?parentId=${parentId}`;
                showElementAs(backBtn, 'inline-flex');
            }
        }
    }

    // 加载商品列表（使用API）
    await loadProducts();
}

// 加载分类选项
async function loadCategoryOptions() {
    try {
        const response = await adminApiRequest('/categories/admin/list', {
            method: 'GET'
        });

        if (response.success) {
            const categories = response.data || [];
            populateCategorySelects(categories);
            return categories;
        } else {
            console.warn('加载分类失败，使用默认分类');
            return [];
        }
    } catch (error) {
        console.warn('加载分类选项失败:', error);
        return [];
    }
}

// 填充分类下拉框
function populateCategorySelects(categories) {
    const categoryFilter = document.getElementById('categoryFilter');
    const productCategory = document.getElementById('productCategory');

    // 筛选下拉框
    if (categoryFilter) {
        let filterHtml = '<option value="">全部分类</option>';
        categories.forEach(cat => {
            filterHtml += `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`;
        });
        categoryFilter.innerHTML = filterHtml;
    }

    // 商品弹窗中的分类选择（带子分类分组）
    if (productCategory) {
        let modalHtml = '<option value="">请选择分类</option>';
        categories.forEach(cat => {
            modalHtml += `<optgroup label="${escapeHtml(cat.name)}">`;
            if (cat.children && cat.children.length > 0) {
                cat.children.forEach(child => {
                    modalHtml += `<option value="${child.id}">${escapeHtml(child.name)}</option>`;
                });
            }
            modalHtml += '</optgroup>';
        });
        productCategory.innerHTML = modalHtml;
    }
}

async function loadMerchantOptions() {
    try {
        const result = await getMerchantAccountsListAPI({ limit: 100 });
        if (result.success && result.data) {
            const merchants = result.data.accounts || [];
            const merchantFilter = document.getElementById('merchantFilter');
            const productMerchantId = document.getElementById('productMerchantId');

            if (merchantFilter) {
                merchantFilter.innerHTML = '<option value="">全部商户</option>' +
                    merchants.map(m => `<option value="${m.id}">${m.username}</option>`).join('');
            }

            if (productMerchantId) {
                productMerchantId.innerHTML = '<option value="">请选择商户</option>' +
                    merchants.map(m => `<option value="${m.id}">${m.username}</option>`).join('');
            }
        }
    } catch (error) {
        console.error('加载商户列表失败:', error);
        showToast('加载商户列表失败', 'error');
    }
}

async function loadProducts() {
    if (productState.isLoading) return;
    productState.isLoading = true;

    const tbody = document.getElementById('productsTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="8" class="u-table-empty">加载中...</td></tr>';
    }

    try {
        const result = await getProductsListAPI({
            page: productState.currentPage,
            limit: productsPerPage,
            search: productState.filters.search,
            merchant_id: productState.filters.merchant_id,
            category: productState.filters.category,
            status: productState.filters.status
        });

        if (result.success && result.data) {
            productState.products = result.data.products || [];
            renderProducts(result.data.pagination);
        } else {
            showToast(result.message || '加载商品列表失败', 'error');
            productState.products = [];
            renderProducts({ total: 0, totalPages: 1 });
        }
    } catch (error) {
        console.error('加载商品列表错误:', error);
        showToast('加载商品列表失败：' + error.message, 'error');
        productState.products = [];
        renderProducts({ total: 0, totalPages: 1 });
    } finally {
        productState.isLoading = false;
    }
}

function renderProducts(pagination) {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;

    if (productState.products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="u-table-empty">暂无商品数据</td></tr>';
        renderProductPagination(pagination);
        return;
    }

    const getCategoryName = (category) => {
        const categories = {
            // 一级分类
            '1': '家用电器',
            '2': '手机通讯',
            '3': '电脑办公',
            '4': '服饰鞋包',
            '5': '家居日用',
            '6': '母婴玩具',
            '7': '美妆个护',
            '8': '食品生鲜',
            '9': '汽车用品',
            '10': '图书音像',
            // 二级分类 - 家用电器
            '11': '电视',
            '12': '空调',
            '13': '冰箱',
            '14': '洗衣机',
            '15': '厨房电器',
            '16': '生活电器',
            // 二级分类 - 手机通讯
            '21': '手机',
            '22': '手机配件',
            '23': '运营商',
            // 二级分类 - 电脑办公
            '31': '电脑',
            '32': '平板',
            '33': '办公设备',
            '34': '网络产品',
            // 二级分类 - 服饰鞋包
            '41': '男装',
            '42': '女装',
            '43': '童装',
            '44': '鞋靴',
            '45': '箱包皮具',
            // 二级分类 - 家居日用
            '51': '家纺',
            '52': '厨具',
            '53': '清洁',
            '54': '居家装饰',
            // 二级分类 - 母婴玩具
            '61': '奶粉',
            '62': '尿裤湿巾',
            '63': '玩具车床',
            '64': '孕妈专区',
            // 二级分类 - 美妆个护
            '71': '面部护肤',
            '72': '彩妆香水',
            '73': '个人护理',
            '74': '口腔护理',
            // 二级分类 - 食品生鲜
            '81': '休闲食品',
            '82': '粮油调味',
            '83': '生鲜食品',
            '84': '饮料酒水',
            // 二级分类 - 汽车用品
            '91': '车载电子',
            '92': '维修保养',
            '93': '装饰美容',
            // 二级分类 - 图书音像
            '101': '图书',
            '102': '音像制品',
            '103': '电子书',
            // 向后兼容旧分类
            'electronics': '电子产品',
            'clothing': '服装',
            'food': '食品',
            'books': '图书',
            'home': '家居'
        };
        return categories[category] || category || '-';
    };

    const getStatusText = (status) => {
        // 状态值直接使用中文（数据库已存储中文）
        const validStatuses = ['在售', '下架', '售罄'];
        return validStatuses.includes(status) ? status : (status || '在售');
    };

    const getStatusClass = (status) => {
        const classMap = {
            '在售': 'product-status-onsale',
            '下架': 'product-status-offsale',
            '售罄': 'product-status-soldout',
            // 向后兼容英文值
            'on_sale': 'product-status-onsale',
            'off_sale': 'product-status-offsale',
            'sold_out': 'product-status-soldout'
        };
        return classMap[status] || 'product-status-onsale';
    };

    tbody.innerHTML = productState.products.map(product => `
        <tr>
            <td>${product.id}</td>
            <td>${escapeHtml(product.name) || '-'}</td>
            <td>${escapeHtml(product.merchant_username) || '-'}</td>
            <td><span class="category-tag">${escapeHtml(product.parent_category_name || getCategoryName(product.category_id))}</span></td>
            <td>¥${parseFloat(product.price || 0).toFixed(2)}</td>
            <td>${product.stock || 0}</td>
            <td><span class="product-status ${getStatusClass(product.status)}">${escapeHtml(getStatusText(product.status))}</span></td>
            <td>
                <div class="action-buttons">
                    <a href="product-form.html?id=${product.id}" class="action-btn action-btn-edit">编辑</a>
                    <button class="action-btn action-btn-delete" onclick="deleteProductConfirm(${product.id})">删除</button>
                </div>
            </td>
        </tr>
    `).join('');

    renderProductPagination(pagination);
}

function renderProductPagination(pagination) {
    const paginationEl = document.getElementById('productPagination');
    if (!paginationEl) return;

    const totalPages = pagination?.totalPages || 1;
    const currentPage = pagination?.page || 1;

    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }

    let html = '';
    html += `<button onclick="goToProductPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>上一页</button>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToProductPage(${i})">${i}</button>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += `<span>...</span>`;
        }
    }

    html += `<button onclick="goToProductPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>下一页</button>`;
    paginationEl.innerHTML = html;
}

async function goToProductPage(page) {
    if (page < 1) return;

    productState.currentPage = page;
    await loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleProductSearch(event) {
    if (event.key === 'Enter') {
        performProductSearch();
    }
}

async function performProductSearch() {
    const search = document.getElementById('productSearch').value.trim();
    productState.filters.search = search;
    productState.currentPage = 1;
    await loadProducts();
}

async function applyProductFilters() {
    const merchant_id = document.getElementById('merchantFilter').value;
    const category = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;

    productState.filters.merchant_id = merchant_id;
    productState.filters.category = category;
    productState.filters.status = status;
    productState.currentPage = 1;
    await loadProducts();
}

function showAddProductModal() {
    document.getElementById('productModalTitle').textContent = '添加商品';
    document.getElementById('productId').value = '';
    document.getElementById('productName').value = '';
    document.getElementById('productMerchantId').value = '';
    document.getElementById('productCategory').value = '';
    document.getElementById('productPrice').value = '';
    document.getElementById('productOriginalPrice').value = '';
    document.getElementById('productStock').value = '';
    document.getElementById('productDescription').value = '';
    document.getElementById('productImage').value = '';
    document.getElementById('productStatus').value = 'on_sale';
    const productModal = document.getElementById('productModal');
    showElementAs(productModal, 'flex');
}

async function editProduct(id) {
    try {
        const result = await getProductDetailAPI(id);
        if (!result.success || !result.data) {
            showToast('商品不存在', 'error');
            return;
        }

        const product = result.data;
        document.getElementById('productModalTitle').textContent = '编辑商品';
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name || '';
        document.getElementById('productMerchantId').value = product.merchant_id || '';
        document.getElementById('productCategory').value = product.category_id || '';
        document.getElementById('productPrice').value = product.price || '';
        document.getElementById('productOriginalPrice').value = product.original_price || '';
        document.getElementById('productStock').value = product.stock || '';
        document.getElementById('productDescription').value = product.description || '';

        // 处理图片字段
        let imagesStr = '';
        if (product.images) {
            try {
                const images = typeof product.images === 'string'
                    ? JSON.parse(product.images)
                    : product.images;
                imagesStr = Array.isArray(images) ? images.join(', ') : images;
            } catch (e) {
                imagesStr = product.images;
            }
        }
        document.getElementById('productImage').value = imagesStr;
        document.getElementById('productStatus').value = product.status || 'on_sale';
        const productModal = document.getElementById('productModal');
        showElementAs(productModal, 'flex');
    } catch (error) {
        console.error('获取商品详情失败:', error);
        showToast('获取商品详情失败', 'error');
    }
}

function closeProductModal() {
    const productModal = document.getElementById('productModal');
    hideElement(productModal);
}

async function saveProduct() {
    const id = document.getElementById('productId').value;
    const name = document.getElementById('productName').value.trim();
    const merchant_id = document.getElementById('productMerchantId').value;
    const category_id = document.getElementById('productCategory').value;
    const price = document.getElementById('productPrice').value;
    const original_price = document.getElementById('productOriginalPrice').value;
    const stock = document.getElementById('productStock').value;
    const description = document.getElementById('productDescription').value.trim();
    const imageInput = document.getElementById('productImage').value.trim();
    const status = document.getElementById('productStatus').value;

    // 验证必填字段
    if (!name) {
        showToast('请输入商品名称', 'warning');
        return;
    }
    if (!merchant_id) {
        showToast('请选择所属商户', 'warning');
        return;
    }
    if (!category_id) {
        showToast('请选择商品分类', 'warning');
        return;
    }
    if (!price || isNaN(parseFloat(price))) {
        showToast('请输入有效商品价格', 'warning');
        return;
    }
    if (stock === '' || isNaN(parseInt(stock))) {
        showToast('请输入库存数量', 'warning');
        return;
    }

    // 处理图片数组
    const images = imageInput
        ? imageInput.split(',').map(img => img.trim()).filter(img => img)
        : [];

    const productData = {
        name,
        merchant_id: parseInt(merchant_id),
        category_id,
        price: parseFloat(price),
        original_price: original_price ? parseFloat(original_price) : null,
        stock: parseInt(stock),
        description: description || null,
        images,
        status
    };

    try {
        let result;
        if (id) {
            // 更新商品
            result = await updateProductAPI(parseInt(id), productData);
        } else {
            // 创建商品
            result = await createProductAPI(productData);
        }

        if (result.success) {
            showToast(id ? '商品更新成功' : '商品添加成功', 'success');
            closeProductModal();
            await loadProducts();
        } else {
            showToast(result.message || '保存失败', 'error');
        }
    } catch (error) {
        console.error('保存商品失败:', error);
        showToast('保存失败：' + error.message, 'error');
    }
}

async function deleteProductConfirm(id) {
    if (!confirm('确定要删除这个商品吗？此操作不可恢复。')) {
        return;
    }

    try {
        const result = await deleteProductAPI(id);
        if (result.success) {
            showToast('商品删除成功', 'success');
            await loadProducts();
        } else {
            showToast(result.message || '删除失败', 'error');
        }
    } catch (error) {
        console.error('删除商品失败:', error);
        showToast('删除失败：' + error.message, 'error');
    }
}

// ==================== 工具函数 ====================

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ==================== 登录功能覆盖（接入后端 API） ====================
// 说明：为兼容旧代码，前面保留了基于 localStorage 的 handleAdminLogin，这里通过重新定义
// 同名函数的方式接入后端 API，浏览器将使用此新版实现。
async function handleAdminLogin() {
    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value;
    const messageEl = document.getElementById('loginMessage');

    if (!username || !password) {
        showMessage(messageEl, '请填写用户名和密码', 'error');
        return;
    }

    try {
        const res = await adminLoginAPI(username, password);

        if (res && res.success && res.data) {
            const { admin, token } = res.data;

            if (token) {
                localStorage.setItem('adminAuthToken', token);
                // 兼容旧的登录标记逻辑
                localStorage.setItem('adminLoggedIn', 'true');
            }

            if (admin && typeof setCurrentAdmin === 'function') {
                setCurrentAdmin(admin);
            }

            showMessage(messageEl, res.message || '登录成功', 'success');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 800);
        } else {
            showMessage(messageEl, (res && res.message) || '用户名或密码错误', 'error');
        }
    } catch (error) {
        console.error('管理员登录错误:', error);
        const msg = error.message && !error.message.includes('fetch')
            ? error.message
            : '登录失败，请检查后端服务是否运行或稍后重试';
        showMessage(messageEl, msg, 'error');
    }
}

// ==================== 商户信息快速选择功能 ====================

// 初始化商户选择下拉框
function initMerchantDropdowns() {
    const merchants = getAllMerchants();
    const merchantSelect = document.getElementById('merchantSelect');

    if (!merchantSelect) return;

    // 清空现有选项（保留默认选项）
    merchantSelect.innerHTML = '<option value="">-- 请选择商户 --</option>';

    // 添加商户选项
    merchants.forEach(merchant => {
        const option = document.createElement('option');
        option.value = merchant.id;
        option.textContent = `${merchant.name} (${merchant.contact || '未设置联系人'})`;
        merchantSelect.appendChild(option);
    });
}

// 处理商户选择
function handleMerchantSelection() {
    const merchantSelect = document.getElementById('merchantSelect');
    const accountInfoSelect = document.getElementById('accountInfoSelect');
    const shopInfoSelect = document.getElementById('shopInfoSelect');

    const selectedMerchantId = merchantSelect.value;

    if (!selectedMerchantId) {
        // 重置下拉框
        accountInfoSelect.innerHTML = '<option value="">-- 请先选择商户 --</option>';
        shopInfoSelect.innerHTML = '<option value="">-- 请先选择商户 --</option>';
        accountInfoSelect.disabled = true;
        shopInfoSelect.disabled = true;
        closePreview();
        return;
    }

    // 启用信息下拉框
    accountInfoSelect.disabled = false;
    shopInfoSelect.disabled = false;

    // 获取商户信息
    const merchant = getMerchantById(parseInt(selectedMerchantId));
    if (!merchant) {
        showToast('获取商户信息失败', 'error');
        return;
    }

    // 填充账户信息下拉框
    fillAccountInfoDropdown(merchant);

    // 填充店铺信息下拉框
    fillShopInfoDropdown(merchant);
}

// 填充账户信息下拉框
function fillAccountInfoDropdown(merchant) {
    const accountInfoSelect = document.getElementById('accountInfoSelect');

    const accountOptions = [
        { value: 'id', label: `账户ID: ${merchant.id}` },
        { value: 'username', label: `用户名: ${merchant.username || '未设置'}` },
        { value: 'email', label: `邮箱: ${merchant.email || '未设置'}` },
        { value: 'phone', label: `电话: ${merchant.phone || '未设置'}` },
        { value: 'contact', label: `联系人: ${merchant.contact || '未设置'}` },
        { value: 'status', label: `状态: ${merchant.status === 'active' ? '正常' : '禁用'}` },
        { value: 'createdAt', label: `注册时间: ${formatDate(merchant.createdAt)}` }
    ];

    accountInfoSelect.innerHTML = '<option value="">-- 选择账户信息 --</option>';
    accountOptions.forEach(option => {
        const opt = document.createElement('option');
        opt.value = option.value;
        opt.textContent = option.label;
        accountInfoSelect.appendChild(opt);
    });
}

// 填充店铺信息下拉框
function fillShopInfoDropdown(merchant) {
    const shopInfoSelect = document.getElementById('shopInfoSelect');

    // 获取商户的商品数量
    const products = getAllProducts();
    const merchantProducts = products.filter(p => p.merchantId === merchant.id);

    const shopOptions = [
        { value: 'name', label: `店铺名称: ${merchant.name || '未设置'}` },
        { value: 'type', label: `店铺类型: ${merchant.type || '普通店铺'}` },
        { value: 'address', label: `店铺地址: ${formatAddress(merchant.address)}` },
        { value: 'productCount', label: `商品数量: ${merchantProducts.length} 件` },
        { value: 'status', label: `营业状态: ${merchant.status === 'active' ? '营业中' : '已停业'}` },
        { value: 'createdAt', label: `开店时间: ${formatDate(merchant.createdAt)}` }
    ];

    shopInfoSelect.innerHTML = '<option value="">-- 选择店铺信息 --</option>';
    shopOptions.forEach(option => {
        const opt = document.createElement('option');
        opt.value = option.value;
        opt.textContent = option.label;
        shopInfoSelect.appendChild(opt);
    });
}

// 处理账户信息选择
function handleAccountInfoSelection() {
    const merchantSelect = document.getElementById('merchantSelect');
    const accountInfoSelect = document.getElementById('accountInfoSelect');

    const selectedMerchantId = merchantSelect.value;
    const selectedInfo = accountInfoSelect.value;

    if (!selectedMerchantId || !selectedInfo) {
        closePreview();
        return;
    }

    const merchant = getMerchantById(parseInt(selectedMerchantId));
    if (!merchant) return;

    showAccountInfoPreview(merchant, selectedInfo);
}

// 处理店铺信息选择
function handleShopInfoSelection() {
    const merchantSelect = document.getElementById('merchantSelect');
    const shopInfoSelect = document.getElementById('shopInfoSelect');

    const selectedMerchantId = merchantSelect.value;
    const selectedInfo = shopInfoSelect.value;

    if (!selectedMerchantId || !selectedInfo) {
        closePreview();
        return;
    }

    const merchant = getMerchantById(parseInt(selectedMerchantId));
    if (!merchant) return;

    showShopInfoPreview(merchant, selectedInfo);
}

// 显示账户信息预览
function showAccountInfoPreview(merchant, infoType) {
    const previewSection = document.getElementById('infoPreviewSection');
    const previewTitle = document.getElementById('previewTitle');
    const previewContent = document.getElementById('previewContent');

    previewTitle.textContent = '账户信息详情';

    let content = '';
    const products = getAllProducts();
    const merchantProducts = products.filter(p => p.merchantId === merchant.id);

    switch(infoType) {
        case 'id':
            content = `
                <div class="preview-item">
                    <span class="preview-label">账户ID</span>
                    <span class="preview-value">${merchant.id}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">系统标识</span>
                    <span class="preview-value">M${String(merchant.id).padStart(6, '0')}</span>
                </div>
            `;
            break;
        case 'username':
            content = `
                <div class="preview-item">
                    <span class="preview-label">用户名</span>
                    <span class="preview-value">${merchant.username || '未设置'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">登录账号</span>
                    <span class="preview-value">${merchant.username || '未设置'}</span>
                </div>
            `;
            break;
        case 'email':
            content = `
                <div class="preview-item">
                    <span class="preview-label">邮箱地址</span>
                    <span class="preview-value">${merchant.email || '未设置'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">邮箱验证</span>
                    <span class="preview-value">${merchant.email ? '已验证' : '未验证'}</span>
                </div>
            `;
            break;
        case 'phone':
            content = `
                <div class="preview-item">
                    <span class="preview-label">手机号码</span>
                    <span class="preview-value">${merchant.phone || '未设置'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">短信验证</span>
                    <span class="preview-value">${merchant.phone ? '已验证' : '未验证'}</span>
                </div>
            `;
            break;
        case 'contact':
            content = `
                <div class="preview-item">
                    <span class="preview-label">联系人姓名</span>
                    <span class="preview-value">${merchant.contact || '未设置'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">联系人角色</span>
                    <span class="preview-value">店主/管理员</span>
                </div>
            `;
            break;
        case 'status':
            content = `
                <div class="preview-item">
                    <span class="preview-label">账户状态</span>
                    <span class="preview-value">
                        <span class="preview-status status-${merchant.status || 'active'}">
                            ${merchant.status === 'active' ? '正常' : '禁用'}
                        </span>
                    </span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">最后登录</span>
                    <span class="preview-value">${formatDate(merchant.lastLoginAt || merchant.createdAt)}</span>
                </div>
            `;
            break;
        case 'createdAt':
            content = `
                <div class="preview-item">
                    <span class="preview-label">注册时间</span>
                    <span class="preview-value">${formatDate(merchant.createdAt)}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">注册天数</span>
                    <span class="preview-value">${calculateDaysSince(merchant.createdAt)} 天</span>
                </div>
            `;
            break;
    }

    // 添加通用操作按钮
    content += `
        <div class="preview-item u-preview-divider">
            <span class="preview-label">快速操作</span>
            <div class="action-buttons">
                <button class="action-btn action-btn-edit" onclick="window.location.href='merchant-account.html?id=${merchant.id}'">查看账户</button>
                <button class="action-btn action-btn-edit" onclick="window.location.href='edit-merchant.html?id=${merchant.id}'">编辑商户</button>
            </div>
        </div>
    `;

    previewContent.innerHTML = content;
    showElementAs(previewSection, 'block');
}

// 显示店铺信息预览
function showShopInfoPreview(merchant, infoType) {
    const previewSection = document.getElementById('infoPreviewSection');
    const previewTitle = document.getElementById('previewTitle');
    const previewContent = document.getElementById('previewContent');

    previewTitle.textContent = '店铺信息详情';

    let content = '';
    const products = getAllProducts();
    const merchantProducts = products.filter(p => p.merchantId === merchant.id);
    const activeProducts = merchantProducts.filter(p => p.status !== 'off-sale');

    switch(infoType) {
        case 'name':
            content = `
                <div class="preview-item">
                    <span class="preview-label">店铺名称</span>
                    <span class="preview-value">${merchant.name || '未设置'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">店铺简称</span>
                    <span class="preview-value">${merchant.name ? merchant.name.substring(0, 10) : '未设置'}</span>
                </div>
            `;
            break;
        case 'type':
            content = `
                <div class="preview-item">
                    <span class="preview-label">店铺类型</span>
                    <span class="preview-value">${merchant.type || '普通店铺'}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">店铺等级</span>
                    <span class="preview-value">${merchant.level || '普通商户'}</span>
                </div>
            `;
            break;
        case 'address':
            content = `
                <div class="preview-item">
                    <span class="preview-label">店铺地址</span>
                    <span class="preview-value">${formatAddress(merchant.address)}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">配送范围</span>
                    <span class="preview-value">全国配送</span>
                </div>
            `;
            break;
        case 'productCount':
            content = `
                <div class="preview-item">
                    <span class="preview-label">商品总数</span>
                    <span class="preview-value">${merchantProducts.length} 件</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">在售商品</span>
                    <span class="preview-value">${activeProducts.length} 件</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">下架商品</span>
                    <span class="preview-value">${merchantProducts.length - activeProducts.length} 件</span>
                </div>
            `;
            break;
        case 'status':
            content = `
                <div class="preview-item">
                    <span class="preview-label">营业状态</span>
                    <span class="preview-value">
                        <span class="preview-status status-${merchant.status || 'active'}">
                            ${merchant.status === 'active' ? '营业中' : '已停业'}
                        </span>
                    </span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">店铺评分</span>
                    <span class="preview-value">${merchant.rating ? '⭐ ' + merchant.rating.toFixed(1) : '暂无评分'}</span>
                </div>
            `;
            break;
        case 'createdAt':
            content = `
                <div class="preview-item">
                    <span class="preview-label">开店时间</span>
                    <span class="preview-value">${formatDate(merchant.createdAt)}</span>
                </div>
                <div class="preview-item">
                    <span class="preview-label">营业天数</span>
                    <span class="preview-value">${calculateDaysSince(merchant.createdAt)} 天</span>
                </div>
            `;
            break;
    }

    // 添加通用操作按钮
    content += `
        <div class="preview-item u-preview-divider">
            <span class="preview-label">快速操作</span>
            <div class="action-buttons">
                <button class="action-btn action-btn-edit" onclick="window.location.href='merchant-info.html?id=${merchant.id}'">查看店铺</button>
                <button class="action-btn action-btn-edit" onclick="window.location.href='products.html?merchant=${merchant.id}'">查看商品</button>
            </div>
        </div>
    `;

    previewContent.innerHTML = content;
    showElementAs(previewSection, 'block');
}

// 关闭预览
function closePreview() {
    const previewSection = document.getElementById('infoPreviewSection');
    hideElement(previewSection);
}

// 计算日期差（天数）
function calculateDaysSince(dateString) {
    if (!dateString) return 0;
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// ==================== 地址级联选择功能 ====================

// 格式化地址对象为字符串
function formatAddress(address) {
    if (!address) return '未设置';
    if (typeof address === 'string') return address || '未设置';
    const parts = [
        address.province,
        address.city,
        address.district,
        address.detail
    ].filter(p => p && p.trim());
    return parts.length > 0 ? parts.join(' ') : '未设置';
}

// 获取地址显示文本

// 初始化地址选择器
function initAddressSelector(prefixId) {
    const provinceSelect = document.getElementById(prefixId + 'Province');
    const citySelect = document.getElementById(prefixId + 'City');
    const districtSelect = document.getElementById(prefixId + 'District');

    if (!provinceSelect || !window.ChinaAddressData) return;

    // 加载省份数据
    const provinces = window.ChinaAddressData.provinces;
    provinceSelect.innerHTML = '<option value="">-- 请选择省份 --</option>';
    provinces.forEach(p => {
        const option = document.createElement('option');
        option.value = JSON.stringify({ code: p.code, name: p.name });
        option.textContent = p.name;
        provinceSelect.appendChild(option);
    });

    // 重置城市和区县下拉框
    citySelect.innerHTML = '<option value="">-- 请选择城市 --</option>';
    citySelect.disabled = true;
    districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
    districtSelect.disabled = true;
}

// 省份选择变化处理
function onProvinceChange(prefixId) {
    const provinceSelect = document.getElementById(prefixId + 'Province');
    const citySelect = document.getElementById(prefixId + 'City');
    const districtSelect = document.getElementById(prefixId + 'District');

    if (!provinceSelect || !citySelect || !districtSelect) return;

    const selectedValue = provinceSelect.value;
    if (!selectedValue) {
        citySelect.innerHTML = '<option value="">-- 请选择城市 --</option>';
        citySelect.disabled = true;
        districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
        districtSelect.disabled = true;
        return;
    }

    const provinceData = JSON.parse(selectedValue);
    const cities = window.ChinaAddressData.getCities(provinceData.code);

    citySelect.innerHTML = '<option value="">-- 请选择城市 --</option>';
    cities.forEach(c => {
        const option = document.createElement('option');
        option.value = JSON.stringify({ code: c.code, name: c.name });
        option.textContent = c.name;
        citySelect.appendChild(option);
    });
    citySelect.disabled = false;
    districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
    districtSelect.disabled = true;
}

// 城市选择变化处理
function onCityChange(prefixId) {
    const citySelect = document.getElementById(prefixId + 'City');
    const districtSelect = document.getElementById(prefixId + 'District');

    if (!citySelect || !districtSelect) return;

    const selectedValue = citySelect.value;
    if (!selectedValue) {
        districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
        districtSelect.disabled = true;
        return;
    }

    const cityData = JSON.parse(selectedValue);
    const districts = window.ChinaAddressData.getDistricts(cityData.code);

    districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
    districts.forEach(d => {
        const option = document.createElement('option');
        option.value = JSON.stringify({ code: d.code, name: d.name });
        option.textContent = d.name;
        districtSelect.appendChild(option);
    });
    districtSelect.disabled = false;
}

// 获取地址数据对象
function getAddressData(prefixId) {
    const provinceSelect = document.getElementById(prefixId + 'Province');
    const citySelect = document.getElementById(prefixId + 'City');
    const districtSelect = document.getElementById(prefixId + 'District');
    const detailInput = document.getElementById(prefixId + 'AddressDetail');

    let addressData = {
        province: '',
        provinceCode: '',
        city: '',
        cityCode: '',
        district: '',
        districtCode: '',
        detail: ''
    };

    if (provinceSelect && provinceSelect.value) {
        const p = JSON.parse(provinceSelect.value);
        addressData.provinceCode = p.code;
        addressData.province = p.name;
    }

    if (citySelect && citySelect.value) {
        const c = JSON.parse(citySelect.value);
        addressData.cityCode = c.code;
        addressData.city = c.name;
    }

    if (districtSelect && districtSelect.value) {
        const d = JSON.parse(districtSelect.value);
        addressData.districtCode = d.code;
        addressData.district = d.name;
    }

    if (detailInput) {
        addressData.detail = detailInput.value.trim();
    }

    return addressData;
}

// 设置地址选择器的值
function setAddressSelector(prefixId, addressData) {
    if (!window.ChinaAddressData) return;

    const provinceSelect = document.getElementById(prefixId + 'Province');
    const citySelect = document.getElementById(prefixId + 'City');
    const districtSelect = document.getElementById(prefixId + 'District');
    const detailInput = document.getElementById(prefixId + 'AddressDetail');

    // 先初始化省份列表
    const provinces = window.ChinaAddressData.provinces;
    provinceSelect.innerHTML = '<option value="">-- 请选择省份 --</option>';
    provinces.forEach(p => {
        const option = document.createElement('option');
        option.value = JSON.stringify({ code: p.code, name: p.name });
        option.textContent = p.name;
        if (addressData.provinceCode && p.code === addressData.provinceCode) {
            option.selected = true;
        }
        provinceSelect.appendChild(option);
    });

    // 如果有省份数据，加载城市
    if (addressData.provinceCode) {
        const cities = window.ChinaAddressData.getCities(addressData.provinceCode);
        citySelect.innerHTML = '<option value="">-- 请选择城市 --</option>';
        citySelect.disabled = false;
        cities.forEach(c => {
            const option = document.createElement('option');
            option.value = JSON.stringify({ code: c.code, name: c.name });
            option.textContent = c.name;
            if (addressData.cityCode && c.code === addressData.cityCode) {
                option.selected = true;
            }
            citySelect.appendChild(option);
        });
    }

    // 如果有城市数据，加载区县
    if (addressData.cityCode) {
        const districts = window.ChinaAddressData.getDistricts(addressData.cityCode);
        districtSelect.innerHTML = '<option value="">-- 请选择区县 --</option>';
        districtSelect.disabled = false;
        districts.forEach(d => {
            const option = document.createElement('option');
            option.value = JSON.stringify({ code: d.code, name: d.name });
            option.textContent = d.name;
            if (addressData.districtCode && d.code === addressData.districtCode) {
                option.selected = true;
            }
            districtSelect.appendChild(option);
        });
    }

    // 设置详细地址
    if (detailInput && addressData.detail) {
        detailInput.value = addressData.detail;
    }
}

// ==================== 侧边栏子菜单功能 ====================

// 页面加载时初始化侧边栏
document.addEventListener('DOMContentLoaded', function() {
    if (typeof initAdminSidebarLayout === 'function') {
        initAdminSidebarLayout();
    } else {
        initSidebarSubmenu();
        setSidebarActiveState();
    }
});

