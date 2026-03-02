// 管理员后台数据管理

// ==================== 管理员登录 ====================

// 检查管理员是否已登录
function isAdminLoggedIn() {
    const admin = localStorage.getItem('adminLoggedIn');
    return admin === 'true';
}

// 设置管理员登录状态
function setAdminLoggedIn(status) {
    localStorage.setItem('adminLoggedIn', status ? 'true' : 'false');
}

// 获取当前登录的管理员信息
function getCurrentAdmin() {
    const admin = localStorage.getItem('currentAdmin');
    return admin ? JSON.parse(admin) : null;
}

// 设置当前登录的管理员信息
function setCurrentAdmin(admin) {
    localStorage.setItem('currentAdmin', JSON.stringify(admin));
}

// 管理员登录验证
function adminLogin(username, password) {
    // 默认管理员账号
    if (username === 'admin' && password === 'admin123') {
        const admin = {
            id: 1,
            username: 'admin',
            name: '管理员'
        };
        setCurrentAdmin(admin);
        setAdminLoggedIn(true);
        return { success: true, message: '登录成功' };
    }
    return { success: false, message: '用户名或密码错误' };
}

// 管理员退出登录
function adminLogout() {
    setAdminLoggedIn(false);
    localStorage.removeItem('currentAdmin');
}

// ==================== 用户管理 ====================
// ⚠️ 已废弃：这些函数已迁移到后端 API，请使用 Admin_GL/js/api.js 中的 API 函数
// 保留这些函数仅用于兼容首页概览等页面，未来将完全移除

// 获取所有用户（已废弃，仅用于兼容）
function getAllUsers() {
    const users = localStorage.getItem('adminUsers');
    return users ? JSON.parse(users) : [];
}

// 保存用户列表（已废弃）
function saveAllUsers(users) {
    localStorage.setItem('adminUsers', JSON.stringify(users));
}

// 添加用户（已废弃，请使用 createUserAPI）
function addUser(user) {
    const users = getAllUsers();
    user.id = user.id || Date.now();
    user.createdAt = user.createdAt || new Date().toISOString();
    users.push(user);
    saveAllUsers(users);
    return user;
}

// 更新用户（已废弃，请使用 updateUserAPI）
function updateUser(id, updates) {
    const users = getAllUsers();
    const index = users.findIndex(u => u.id === parseInt(id));
    if (index !== -1) {
        users[index] = { ...users[index], ...updates, updatedAt: new Date().toISOString() };
        saveAllUsers(users);
        return users[index];
    }
    return null;
}

// 删除用户（已废弃，请使用 deleteUserAPI）
function deleteUser(id) {
    const users = getAllUsers();
    const newUsers = users.filter(u => u.id !== parseInt(id));
    saveAllUsers(newUsers);
    return newUsers;
}

// 根据ID获取用户（已废弃，请使用 getUserDetailAPI）
function getUserById(id) {
    const users = getAllUsers();
    return users.find(u => u.id === parseInt(id));
}

// ==================== 商户管理 ====================
// ⚠️ 已废弃：这些函数已迁移到后端 API，请使用 Admin_GL/js/api.js 中的 API 函数
// 保留这些函数仅用于兼容，未来将完全移除

// 获取所有商户（已废弃，仅用于兼容）
function getAllMerchants() {
    const merchants = localStorage.getItem('adminMerchants');
    return merchants ? JSON.parse(merchants) : [];
}

// 保存商户列表（已废弃）
function saveAllMerchants(merchants) {
    localStorage.setItem('adminMerchants', JSON.stringify(merchants));
}

// 添加商户（已废弃，请使用 createMerchantAPI）
function addMerchant(merchant) {
    const merchants = getAllMerchants();
    merchant.id = merchant.id || Date.now();
    merchant.createdAt = merchant.createdAt || new Date().toISOString();
    merchants.push(merchant);
    saveAllMerchants(merchants);
    return merchant;
}

// 更新商户（已废弃，请使用 updateMerchantAPI）
function updateMerchant(id, updates) {
    const merchants = getAllMerchants();
    const index = merchants.findIndex(m => m.id === parseInt(id));
    if (index !== -1) {
        merchants[index] = { ...merchants[index], ...updates, updatedAt: new Date().toISOString() };
        saveAllMerchants(merchants);
        return merchants[index];
    }
    return null;
}

// 删除商户（已废弃，请使用 deleteMerchantAPI）
function deleteMerchant(id) {
    const merchants = getAllMerchants();
    const newMerchants = merchants.filter(m => m.id !== parseInt(id));
    saveAllMerchants(newMerchants);
    return newMerchants;
}

// 根据ID获取商户（已废弃，请使用 getMerchantDetailAPI）
function getMerchantById(id) {
    const merchants = getAllMerchants();
    return merchants.find(m => m.id === parseInt(id));
}

// ==================== 商品管理 ====================

// 获取所有商品（从用户端和商户端合并）
function getAllProducts() {
    // 从用户端获取商品
    const userProducts = localStorage.getItem('productsData');
    const userProductsList = userProducts ? JSON.parse(userProducts) : [];
    
    // 从商户端获取商品
    const merchantProducts = localStorage.getItem('merchantProducts');
    const merchantProductsList = merchantProducts ? JSON.parse(merchantProducts) : [];
    
    // 合并并去重（以ID为准）
    const allProducts = [...userProductsList, ...merchantProductsList];
    const uniqueProducts = [];
    const seenIds = new Set();
    
    allProducts.forEach(product => {
        if (!seenIds.has(product.id)) {
            seenIds.add(product.id);
            uniqueProducts.push(product);
        }
    });
    
    return uniqueProducts;
}

// 保存商品（保存到用户端数据）
function saveProduct(product) {
    const products = getAllProducts();
    const index = products.findIndex(p => p.id === product.id);
    
    if (index !== -1) {
        // 更新
        products[index] = { ...products[index], ...product, updatedAt: new Date().toISOString() };
    } else {
        // 新增
        product.id = product.id || Date.now();
        product.createdAt = new Date().toISOString();
        products.push(product);
    }
    
    // 保存到用户端数据
    localStorage.setItem('productsData', JSON.stringify(products));
    return product;
}

// 删除商品
function deleteProduct(id) {
    // 从用户端数据删除
    const userProducts = localStorage.getItem('productsData');
    if (userProducts) {
        const products = JSON.parse(userProducts);
        const newProducts = products.filter(p => p.id !== parseInt(id));
        localStorage.setItem('productsData', JSON.stringify(newProducts));
    }
    
    // 从商户端数据删除
    const merchantProducts = localStorage.getItem('merchantProducts');
    if (merchantProducts) {
        const products = JSON.parse(merchantProducts);
        const newProducts = products.filter(p => p.id !== parseInt(id));
        localStorage.setItem('merchantProducts', JSON.stringify(newProducts));
    }
}

// 根据ID获取商品
function getProductById(id) {
    const products = getAllProducts();
    return products.find(p => p.id === parseInt(id));
}

// ==================== 初始化示例数据 ====================

function initAdminSampleData() {
    // 初始化用户数据
    if (getAllUsers().length === 0) {
        const sampleUsers = [
            {
                id: 1,
                username: 'user1',
                email: 'user1@example.com',
                phone: '13800138001',
                status: 'active',
                createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                username: 'user2',
                email: 'user2@example.com',
                phone: '13800138002',
                status: 'active',
                createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 3,
                username: 'user3',
                email: 'user3@example.com',
                phone: '13800138003',
                status: 'disabled',
                createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        sampleUsers.forEach(user => addUser(user));
    }

    // 初始化商户数据
    if (getAllMerchants().length === 0) {
        const sampleMerchants = [
            {
                id: 1,
                name: '测试店铺',
                contact: '张老板',
                phone: '13800138000',
                email: 'shop1@example.com',
                address: '北京市朝阳区xxx',
                username: 'merchant1',
                status: 'active',
                createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                name: '精品商城',
                contact: '李经理',
                phone: '13900139000',
                email: 'shop2@example.com',
                address: '上海市浦东新区xxx',
                username: 'merchant2',
                status: 'active',
                createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        sampleMerchants.forEach(merchant => addMerchant(merchant));
    }
}

// 页面加载时初始化数据
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', function() {
        const pathname = (window.location.pathname || '').toLowerCase();
        const isDashboardPage = pathname.endsWith('/index.html') || pathname === '/index.html';

        // 首页概览优先展示后端统计，不注入本地示例数据
        if (isDashboardPage) {
            return;
        }

        initAdminSampleData();
    });
}

