// 商家后台数据管理

// ==================== 商家登录 ====================

// 检查商家是否已登录
function isMerchantLoggedIn() {
    const merchant = localStorage.getItem('merchantLoggedIn');
    return merchant === 'true';
}

// 设置商家登录状态
function setMerchantLoggedIn(status) {
    localStorage.setItem('merchantLoggedIn', status ? 'true' : 'false');
}

// 获取当前登录的商家信息
function getCurrentMerchant() {
    const merchant = localStorage.getItem('currentMerchant');
    return merchant ? JSON.parse(merchant) : null;
}

// 设置当前登录的商家信息
function setCurrentMerchant(merchant) {
    localStorage.setItem('currentMerchant', JSON.stringify(merchant));
}

// 商家登录验证
function merchantLogin(username, password) {
    // 从管理员后台获取商户数据
    const adminMerchants = localStorage.getItem('adminMerchants');
    const merchants = adminMerchants ? JSON.parse(adminMerchants) : [];
    
    // 查找匹配的商户
    const merchant = merchants.find(m => 
        m.username === username && 
        (m.password === password || password === 'merchant123') // 兼容默认密码
    );
    
    if (merchant) {
        const merchantInfo = {
            id: merchant.id,
            username: merchant.username,
            name: merchant.name,
            contact: merchant.contact
        };
        setCurrentMerchant(merchantInfo);
        setMerchantLoggedIn(true);
        return { success: true, message: '登录成功', merchant: merchantInfo };
    }
    
    // 如果没有找到，检查是否有默认测试账号
    if (username === 'merchant' && password === 'merchant123') {
        const defaultMerchant = {
            id: 999,
            username: 'merchant',
            name: '测试店铺',
            contact: '测试联系人'
        };
        setCurrentMerchant(defaultMerchant);
        setMerchantLoggedIn(true);
        return { success: true, message: '登录成功', merchant: defaultMerchant };
    }
    
    return { success: false, message: '用户名或密码错误' };
}

// 商家退出登录
function merchantLogout() {
    setMerchantLoggedIn(false);
    localStorage.removeItem('currentMerchant');
}

// 商家注册（写入 adminMerchants，供管理员和商家后台共用）
function registerMerchant({ name, contact, phone, email, username, password }) {
    if (!name || !contact || !phone || !email || !username || !password) {
        return { success: false, message: '请填写完整的注册信息' };
    }

    if (password.length < 6) {
        return { success: false, message: '密码长度至少为6位' };
    }

    const key = 'adminMerchants';
    const merchantsStr = localStorage.getItem(key);
    const merchants = merchantsStr ? JSON.parse(merchantsStr) : [];

    const exists = merchants.find(m => m.username === username || m.email === email);
    if (exists) {
        return { success: false, message: '该账号或邮箱已被占用，请更换后重试' };
    }

    const now = new Date().toISOString();
    const newMerchant = {
        id: Date.now(),
        name,
        contact,
        phone,
        email,
        address: '',
        username,
        password,
        status: 'active',
        createdAt: now
    };

    merchants.push(newMerchant);
    localStorage.setItem(key, JSON.stringify(merchants));

    return { success: true, message: '商家注册成功，请使用新账号登录', merchant: newMerchant };
}

// ==================== 商品管理 ====================

// 获取商家商品列表
function getMerchantProducts() {
    const products = localStorage.getItem('merchantProducts');
    return products ? JSON.parse(products) : [];
}

// 保存商家商品
function saveMerchantProducts(products) {
    localStorage.setItem('merchantProducts', JSON.stringify(products));
}

// 添加商品
function addMerchantProduct(product) {
    const products = getMerchantProducts();
    product.id = Date.now();
    product.createdAt = new Date().toISOString();
    product.status = product.status || 'draft';
    products.push(product);
    saveMerchantProducts(products);
    return product;
}

// 更新商品
function updateMerchantProduct(id, updates) {
    const products = getMerchantProducts();
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
        products[index] = { ...products[index], ...updates, updatedAt: new Date().toISOString() };
        saveMerchantProducts(products);
        return products[index];
    }
    return null;
}

// 删除商品
function deleteMerchantProduct(id) {
    const products = getMerchantProducts();
    const newProducts = products.filter(p => p.id !== id);
    saveMerchantProducts(newProducts);
    return newProducts;
}

// 根据ID获取商品
function getMerchantProductById(id) {
    const products = getMerchantProducts();
    return products.find(p => p.id === parseInt(id));
}

// 获取订单列表
function getMerchantOrders() {
    const orders = localStorage.getItem('merchantOrders');
    return orders ? JSON.parse(orders) : [];
}

// 保存订单
function saveMerchantOrders(orders) {
    localStorage.setItem('merchantOrders', JSON.stringify(orders));
}

// 添加订单
function addMerchantOrder(order) {
    const orders = getMerchantOrders();
    order.id = Date.now();
    order.orderNumber = 'ORD' + Date.now();
    order.createdAt = new Date().toISOString();
    order.status = order.status || 'pending_payment';
    orders.push(order);
    saveMerchantOrders(orders);
    return order;
}

// 更新订单
function updateMerchantOrder(id, updates) {
    const orders = getMerchantOrders();
    const index = orders.findIndex(o => o.id === id);
    if (index !== -1) {
        orders[index] = { ...orders[index], ...updates, updatedAt: new Date().toISOString() };
        saveMerchantOrders(orders);
        return orders[index];
    }
    return null;
}

// 获取售后列表
function getAftersales() {
    const aftersales = localStorage.getItem('aftersales');
    return aftersales ? JSON.parse(aftersales) : [];
}

// 保存售后
function saveAftersales(aftersales) {
    localStorage.setItem('aftersales', JSON.stringify(aftersales));
}

// 添加售后
function addAftersale(aftersale) {
    const aftersales = getAftersales();
    aftersale.id = Date.now();
    aftersale.aftersaleNumber = 'AS' + Date.now();
    aftersale.createdAt = new Date().toISOString();
    aftersale.status = 'pending';
    aftersales.push(aftersale);
    saveAftersales(aftersales);
    return aftersale;
}

// 更新售后
function updateAftersale(id, updates) {
    const aftersales = getAftersales();
    const index = aftersales.findIndex(a => a.id === id);
    if (index !== -1) {
        aftersales[index] = { ...aftersales[index], ...updates, updatedAt: new Date().toISOString() };
        saveAftersales(aftersales);
        return aftersales[index];
    }
    return null;
}

// 获取消息列表
function getMessages() {
    const messages = localStorage.getItem('messages');
    return messages ? JSON.parse(messages) : [];
}

// 保存消息
function saveMessages(messages) {
    localStorage.setItem('messages', JSON.stringify(messages));
}

// 添加消息
function addMessage(message) {
    const messages = getMessages();
    message.id = Date.now();
    message.createdAt = new Date().toISOString();
    message.read = false;
    messages.unshift(message);
    saveMessages(messages);
    return message;
}

// 标记消息为已读
function markMessageAsRead(id) {
    const messages = getMessages();
    const message = messages.find(m => m.id === id);
    if (message) {
        message.read = true;
        saveMessages(messages);
    }
}

// 获取店铺信息
function getShopInfo() {
    const shopInfo = localStorage.getItem('shopInfo');
    return shopInfo ? JSON.parse(shopInfo) : {
        name: '测试店铺',
        description: '',
        logo: '',
        phone: '',
        address: ''
    };
}

// 保存店铺信息
function saveShopInfo(shopInfo) {
    localStorage.setItem('shopInfo', JSON.stringify(shopInfo));
}

// 初始化示例数据
function initSampleData() {
    // 初始化商品数据
    if (getMerchantProducts().length === 0) {
        const sampleProducts = [
            {
                id: 1,
                name: 'iPhone 15 Pro Max',
                category: 'electronics',
                price: 9999,
                stock: 50,
                sales: 1250,
                status: 'on_sale',
                images: ['https://via.placeholder.com/400x400?text=iPhone'],
                description: 'iPhone 15 Pro Max采用钛金属设计，配备A17 Pro芯片',
                specs: { color: ['深空黑色', '原色钛金属'], storage: ['256GB', '512GB'] },
                views: 5600,
                clicks: 3200,
                conversions: 1250
            },
            {
                id: 2,
                name: 'MacBook Pro 16英寸',
                category: 'electronics',
                price: 19999,
                stock: 30,
                sales: 680,
                status: 'on_sale',
                images: ['https://via.placeholder.com/400x400?text=MacBook'],
                description: 'MacBook Pro 16英寸配备M3 Max芯片',
                specs: { color: ['深空灰色', '银色'], storage: ['512GB', '1TB'] },
                views: 4200,
                clicks: 2800,
                conversions: 680
            },
            {
                id: 3,
                name: '时尚休闲T恤',
                category: 'clothing',
                price: 89,
                stock: 5,
                sales: 3200,
                status: 'low_stock',
                images: ['https://via.placeholder.com/400x400?text=T-Shirt'],
                description: '采用100%纯棉材质，柔软舒适',
                specs: { color: ['白色', '黑色'], size: ['S', 'M', 'L'] },
                views: 8500,
                clicks: 6200,
                conversions: 3200
            }
        ];
        saveMerchantProducts(sampleProducts);
    }

    // 初始化订单数据
    if (getMerchantOrders().length === 0) {
        const sampleOrders = [
            {
                id: 1,
                orderNumber: 'ORD20240115001',
                userId: 1,
                userName: '张三',
                userPhone: '13800138000',
                products: [
                    { id: 1, name: 'iPhone 15 Pro Max', quantity: 1, price: 9999, specs: { color: '深空黑色', storage: '256GB' } }
                ],
                totalAmount: 9999,
                status: 'pending_shipment',
                createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                orderNumber: 'ORD20240115002',
                userId: 2,
                userName: '李四',
                userPhone: '13900139000',
                products: [
                    { id: 3, name: '时尚休闲T恤', quantity: 2, price: 89, specs: { color: '白色', size: 'M' } }
                ],
                totalAmount: 178,
                status: 'pending_shipment',
                createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 3,
                orderNumber: 'ORD20240115003',
                userId: 3,
                userName: '王五',
                userPhone: '13700137000',
                products: [
                    { id: 2, name: 'MacBook Pro 16英寸', quantity: 1, price: 19999, specs: { color: '深空灰色', storage: '512GB' } }
                ],
                totalAmount: 19999,
                status: 'shipped',
                shippingCompany: '顺丰速运',
                trackingNumber: 'SF1234567890',
                createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        saveMerchantOrders(sampleOrders);
    }

    // 初始化售后数据
    if (getAftersales().length === 0) {
        const sampleAftersales = [
            {
                id: 1,
                aftersaleNumber: 'AS20240115001',
                orderId: 1,
                orderNumber: 'ORD20240115001',
                userId: 1,
                userName: '张三',
                type: 'refund',
                reason: '不想要了',
                amount: 9999,
                status: 'pending',
                createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        saveAftersales(sampleAftersales);
    }

    // 初始化消息数据
    if (getMessages().length === 0) {
        const sampleMessages = [
            {
                id: 1,
                type: 'order',
                title: '新订单通知',
                content: '您有新的订单：ORD20240115001，请及时处理',
                read: false,
                createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 2,
                type: 'aftersale',
                title: '售后申请通知',
                content: '用户张三申请退款，订单号：ORD20240115001',
                read: false,
                createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
            }
        ];
        saveMessages(sampleMessages);
    }
}

// 页面加载时初始化数据
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', function() {
        initSampleData();
    });
}


