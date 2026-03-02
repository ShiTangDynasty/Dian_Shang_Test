// 商家后台业务逻辑

// ==================== 登录功能 ====================

function handleMerchantLogin() {
    const username = document.getElementById('merchantUsername').value.trim();
    const password = document.getElementById('merchantPassword').value;
    const messageEl = document.getElementById('loginMessage');

    if (!username || !password) {
        showMessage(messageEl, '请填写用户名和密码', 'error');
        return;
    }

    const result = merchantLogin(username, password);
    
    if (result.success) {
        showMessage(messageEl, result.message, 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } else {
        showMessage(messageEl, result.message, 'error');
    }
}

function handleMerchantLogout() {
    if (confirm('确定要退出登录吗？')) {
        merchantLogout();
        window.location.href = 'login.html';
    }
}

// 商家注册
function handleMerchantRegister() {
    const name = document.getElementById('regMerchantName').value.trim();
    const contact = document.getElementById('regContact').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const messageEl = document.getElementById('merchantRegisterMessage');

    if (!name || !contact || !phone || !email || !username || !password || !confirmPassword) {
        showMessage(messageEl, '请填写完整的注册信息', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showMessage(messageEl, '两次输入的密码不一致', 'error');
        return;
    }

    const result = registerMerchant({ name, contact, phone, email, username, password });

    if (result.success) {
        showMessage(messageEl, result.message, 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1200);
    } else {
        showMessage(messageEl, result.message, 'error');
    }
}

function showMessage(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = `form-message ${type}`;
}

// ==================== 登录状态检查 ====================

function checkMerchantLogin() {
    if (!isMerchantLoggedIn()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// ==================== 首页功能 ====================

function initDashboard() {
    if (!checkMerchantLogin()) return;

    // 更新商家名称
    const merchant = getCurrentMerchant();
    if (merchant) {
        const merchantNameEls = document.querySelectorAll('.user-name');
        merchantNameEls.forEach(el => {
            if (el) {
                const text = el.textContent;
                if (text.includes('商家：')) {
                    el.textContent = `商家：${merchant.name || merchant.username}`;
                }
            }
        });
    }

    // 加载统计数据
    const orders = getMerchantOrders();
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter(o => o.createdAt && o.createdAt.startsWith(today));
    const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const pendingShipments = orders.filter(o => o.status === 'pending_shipment').length;
    const aftersales = getAftersales();
    const pendingAftersales = aftersales.filter(a => a.status === 'pending').length;

    const todayOrdersEl = document.getElementById('todayOrders');
    if (todayOrdersEl) todayOrdersEl.textContent = todayOrders.length;

    const todayRevenueEl = document.getElementById('todayRevenue');
    if (todayRevenueEl) todayRevenueEl.textContent = `¥${todayRevenue.toFixed(2)}`;

    const pendingShipmentsEl = document.getElementById('pendingShipments');
    if (pendingShipmentsEl) pendingShipmentsEl.textContent = pendingShipments;

    const pendingAftersalesEl = document.getElementById('pendingAftersales');
    if (pendingAftersalesEl) pendingAftersalesEl.textContent = pendingAftersales;

    // 加载待办事项
    loadPendingOrders();
    loadPendingRefunds();
    loadLowStockProducts();
}

function loadPendingOrders() {
    const orders = getMerchantOrders();
    const pending = orders.filter(o => o.status === 'pending_shipment').slice(0, 5);
    const listEl = document.getElementById('pendingOrdersList');
    if (!listEl) return;

    if (pending.length === 0) {
        listEl.innerHTML = '<div class="todo-item">暂无待发货订单</div>';
        return;
    }

    listEl.innerHTML = pending.map(order => `
        <div class="todo-item">
            <strong>${order.orderNumber}</strong> - ${order.userName} - ¥${(order.totalAmount || 0).toFixed(2)}
        </div>
    `).join('');
}

function loadPendingRefunds() {
    const aftersales = getAftersales();
    const pending = aftersales.filter(a => a.status === 'pending').slice(0, 5);
    const listEl = document.getElementById('pendingRefundsList');
    if (!listEl) return;

    if (pending.length === 0) {
        listEl.innerHTML = '<div class="todo-item">暂无待处理退款</div>';
        return;
    }

    listEl.innerHTML = pending.map(aftersale => `
        <div class="todo-item">
            <strong>${aftersale.aftersaleNumber}</strong> - ${aftersale.userName} - ¥${(aftersale.amount || 0).toFixed(2)}
        </div>
    `).join('');
}

function loadLowStockProducts() {
    const products = getMerchantProducts();
    const lowStock = products.filter(p => (p.stock || 0) < 10).slice(0, 5);
    const listEl = document.getElementById('lowStockList');
    if (!listEl) return;

    if (lowStock.length === 0) {
        listEl.innerHTML = '<div class="todo-item">暂无库存预警商品</div>';
        return;
    }

    listEl.innerHTML = lowStock.map(product => `
        <div class="todo-item">
            <strong>${product.name}</strong> - 库存：${product.stock || 0}
        </div>
    `).join('');
}

// ==================== 商品管理 ====================

let currentProducts = [];
let currentPage = 1;
const productsPerPage = 10;
let uploadedImages = [];

// 商品列表页初始化
function initProductsPage() {
    if (!checkMerchantLogin()) return;
    
    // 更新商家名称
    const merchant = getCurrentMerchant();
    if (merchant) {
        const merchantNameEls = document.querySelectorAll('.user-name');
        merchantNameEls.forEach(el => {
            if (el && el.textContent.includes('商家：')) {
                el.textContent = `商家：${merchant.name || merchant.username}`;
            }
        });
    }
    
    // 自动展开商品管理下拉菜单
    const productDropdown = document.querySelector('.nav-item-dropdown');
    if (productDropdown) {
        expandDropdown(productDropdown);
    }
    
    loadProducts();
}

// 发布商品独立页面初始化
function initProductAddPage() {
    // 新增商品，确保表单是干净的
    const form = document.getElementById('productForm');
    if (form) {
        form.reset();
    }
    const idInput = document.getElementById('productId');
    if (idInput) {
        idInput.value = '';
    }
    uploadedImages = [];
    const uploadedContainer = document.getElementById('uploadedImages');
    if (uploadedContainer) {
        uploadedContainer.innerHTML = '';
    }
    const specsContainer = document.getElementById('specsContainer');
    if (specsContainer) {
        specsContainer.innerHTML = '';
    }
}

// 加载商品列表
function loadProducts() {
    currentProducts = getMerchantProducts();
    renderProducts();
}

// 渲染商品列表
function renderProducts() {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;
    
    // 应用筛选
    let filteredProducts = [...currentProducts];
    
    // 搜索筛选
    const searchTerm = document.getElementById('productSearch')?.value.trim().toLowerCase();
    if (searchTerm) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            (p.sku && p.sku.toLowerCase().includes(searchTerm))
        );
    }
    
    // 状态筛选
    const statusFilter = document.getElementById('statusFilter')?.value;
    if (statusFilter) {
        if (statusFilter === 'low_stock') {
            filteredProducts = filteredProducts.filter(p => (p.stock || 0) < 10);
        } else {
            filteredProducts = filteredProducts.filter(p => p.status === statusFilter);
        }
    }
    
    // 分页
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
    const startIndex = (currentPage - 1) * productsPerPage;
    const paginatedProducts = filteredProducts.slice(startIndex, startIndex + productsPerPage);
    
    if (paginatedProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:#999;">暂无商品数据</td></tr>';
    } else {
        tbody.innerHTML = paginatedProducts.map(product => {
            const statusText = {
                'on_sale': '在售',
                'off_sale': '下架',
                'draft': '草稿'
            }[product.status] || '未知';
            
            const statusClass = {
                'on_sale': 'status-on',
                'off_sale': 'status-off',
                'draft': 'status-draft'
            }[product.status] || '';
            
            const mainImage = product.images && product.images.length > 0 ? product.images[0] : 'https://via.placeholder.com/60';
            
            return `
                <tr>
                    <td><input type="checkbox" class="product-checkbox" value="${product.id}"></td>
                    <td>
                        <div style="display:flex;align-items:center;gap:10px;">
                            <img src="${mainImage}" alt="${product.name}" style="width:60px;height:60px;object-fit:cover;border-radius:4px;">
                            <div>
                                <div style="font-weight:500;margin-bottom:4px;">${product.name || '未命名商品'}</div>
                                <div style="font-size:12px;color:#999;">${product.category || '未分类'}</div>
                            </div>
                        </div>
                    </td>
                    <td>${product.sku || '-'}</td>
                    <td>¥${(product.price || 0).toFixed(2)}</td>
                    <td>${product.stock || 0}</td>
                    <td>${product.sales || 0}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>
                        <div style="display:flex;gap:8px;">
                            ${product.status === 'on_sale' 
                                ? `<button class="btn btn-secondary btn-sm" onclick="toggleProductStatus(${product.id}, 'off_sale')">下架</button>`
                                : `<button class="btn btn-success btn-sm" onclick="toggleProductStatus(${product.id}, 'on_sale')">上架</button>`
                            }
                            <button class="btn btn-primary btn-sm" onclick="editProduct(${product.id})">编辑</button>
                            <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">删除</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }
    
    // 渲染分页
    renderPagination(totalPages);
}

// 渲染分页
function renderPagination(totalPages) {
    const paginationEl = document.getElementById('productPagination');
    if (!paginationEl) return;
    
    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }
    
    let html = '<div style="display:flex;justify-content:center;gap:8px;margin-top:20px;">';
    
    // 上一页
    html += `<button class="btn btn-secondary" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>上一页</button>`;
    
    // 页码
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<button class="btn ${i === currentPage ? 'btn-primary' : 'btn-secondary'}" onclick="changePage(${i})">${i}</button>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += '<span style="padding:8px;">...</span>';
        }
    }
    
    // 下一页
    html += `<button class="btn btn-secondary" onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>下一页</button>`;
    
    html += '</div>';
    paginationEl.innerHTML = html;
}

// 切换页码
function changePage(page) {
    const totalPages = Math.ceil(currentProducts.length / productsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderProducts();
}

// 切换商品视图（左侧下拉菜单）
function switchProductView(viewName, element) {
    // 更新下拉菜单项状态
    document.querySelectorAll('.nav-dropdown-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 如果提供了元素，使用它；否则根据 viewName 查找对应的菜单项
    if (element) {
        element.classList.add('active');
    } else {
        const menuItems = document.querySelectorAll('.nav-dropdown-item');
        menuItems.forEach(item => {
            if (viewName === 'list' && item.textContent.trim() === '商品列表') {
                item.classList.add('active');
            } else if (viewName === 'add' && item.textContent.trim() === '发布商品') {
                item.classList.add('active');
            }
        });
    }
    
    // 确保下拉菜单展开并激活主菜单项
    ensureDropdownExpanded();
    
    // 更新视图显示
    document.querySelectorAll('.product-view').forEach(view => {
        view.classList.remove('active');
    });
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        targetView.classList.add('active');
    }
    
    // 如果切换到发布商品视图，重置表单
    if (viewName === 'add') {
        resetProductForm();
    }
    
    // 如果切换到商品列表视图，重新加载商品列表
    if (viewName === 'list') {
        loadProducts();
    }
}

// 标签页切换（保留兼容性）
function switchTab(tabName) {
    switchProductView(tabName === 'list' ? 'list' : 'add');
}

// 重置商品表单
function resetProductForm() {
    document.getElementById('productId').value = '';
    const form = document.getElementById('productForm');
    if (form) form.reset();
    uploadedImages = [];
    const uploadedImagesEl = document.getElementById('uploadedImages');
    if (uploadedImagesEl) uploadedImagesEl.innerHTML = '';
    const specsContainer = document.getElementById('specsContainer');
    if (specsContainer) specsContainer.innerHTML = '';
    
    // 重置页面标题和按钮文字
    const pageTitle = document.querySelector('#view-add .page-title');
    if (pageTitle) pageTitle.textContent = '商品基础信息';
    const pageActions = document.querySelectorAll('#view-add .page-actions button');
    if (pageActions.length > 0) {
        const submitBtn = Array.from(pageActions).find(btn => btn.textContent.includes('发布') || btn.textContent.includes('保存修改'));
        if (submitBtn) submitBtn.textContent = '发布商品';
    }
}

// 编辑商品
function editProduct(id) {
    const product = getMerchantProductById(id);
    if (!product) {
        alert('商品不存在');
        return;
    }
    
    // 检查是否有下拉菜单，如果有则切换到发布商品视图
    const dropdownMenu = document.querySelector('.nav-dropdown-menu');
    if (dropdownMenu) {
        // 下拉菜单模式
        switchProductView('add');
        
        // 填充表单数据
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name || '';
        document.getElementById('productCategory').value = product.category || '';
        const originalPriceEl = document.getElementById('productOriginalPrice');
        if (originalPriceEl) {
            originalPriceEl.value = product.originalPrice || '';
        }
        document.getElementById('productPrice').value = product.price || '';
        document.getElementById('productStock').value = product.stock || '';
        document.getElementById('productDescription').value = product.description || '';
        
        // 加载图片
        uploadedImages = product.images || [];
        renderUploadedImages();
        
        // 加载规格
        const specsContainer = document.getElementById('specsContainer');
        if (specsContainer) specsContainer.innerHTML = '';
        if (product.specs && product.specs.length > 0) {
            product.specs.forEach((spec, index) => {
                addSpecGroup(spec.name, spec.values);
            });
        }
        
        // 更新页面标题和按钮文字
        const pageTitle = document.querySelector('#view-add .page-title');
        if (pageTitle) pageTitle.textContent = '编辑商品';
        const pageActions = document.querySelectorAll('#view-add .page-actions button');
        if (pageActions.length > 0) {
            const submitBtn = Array.from(pageActions).find(btn => btn.textContent.includes('发布'));
            if (submitBtn) submitBtn.textContent = '保存修改';
        }
    } else {
        // 弹窗模式（兼容旧代码）
        const modal = document.getElementById('productModal');
        if (modal) {
            document.getElementById('productId').value = product.id;
            const modalTitle = document.getElementById('modalTitle');
            if (modalTitle) modalTitle.textContent = '编辑商品';
            document.getElementById('productName').value = product.name || '';
            document.getElementById('productCategory').value = product.category || '';
            const originalPriceElModal = document.getElementById('productOriginalPrice');
            if (originalPriceElModal) {
                originalPriceElModal.value = product.originalPrice || '';
            }
            document.getElementById('productPrice').value = product.price || '';
            document.getElementById('productStock').value = product.stock || '';
            document.getElementById('productDescription').value = product.description || '';
            
            // 加载图片
            uploadedImages = product.images || [];
            renderUploadedImages();
            
            // 加载规格
            const specsContainer = document.getElementById('specsContainer');
            if (specsContainer) specsContainer.innerHTML = '';
            if (product.specs && product.specs.length > 0) {
                product.specs.forEach((spec, index) => {
                    addSpecGroup(spec.name, spec.values);
                });
            }
            
            modal.style.display = 'flex';
        }
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    if (uploadedImages.length + files.length > 5) {
        alert('最多只能上传5张图片');
        return;
    }
    
    Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/')) {
            alert(`${file.name} 不是图片文件`);
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedImages.push(e.target.result);
            renderUploadedImages();
        };
        reader.readAsDataURL(file);
    });
    
    // 清空input，允许重复选择同一文件
    event.target.value = '';
}

// 渲染已上传的图片
function renderUploadedImages() {
    const container = document.getElementById('uploadedImages');
    if (!container) return;
    
    if (uploadedImages.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = uploadedImages.map((img, index) => `
        <div class="uploaded-image-item">
            <img src="${img}" alt="商品图片${index + 1}">
            <button type="button" class="remove-image-btn" onclick="removeImage(${index})" title="删除">×</button>
        </div>
    `).join('');
}

// 删除图片
function removeImage(index) {
    uploadedImages.splice(index, 1);
    renderUploadedImages();
}

// 添加规格组
function addSpecGroup(name = '', values = []) {
    const container = document.getElementById('specsContainer');
    if (!container) return;
    
    const specId = Date.now();
    const specHtml = `
        <div class="spec-group" data-spec-id="${specId}">
            <div style="display:flex;gap:10px;margin-bottom:10px;align-items:center;">
                <input type="text" class="spec-name" placeholder="规格名称（如：颜色）" value="${name}" style="flex:1;padding:8px;border:1px solid #ddd;border-radius:4px;">
                <button type="button" class="btn btn-danger btn-sm" onclick="removeSpecGroup(${specId})">删除</button>
            </div>
            <div class="spec-values" data-spec-id="${specId}">
                ${values.map((val, idx) => `
                    <div class="spec-value-item" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;">
                        <input type="text" class="spec-value-input" placeholder="规格值（如：红色）" value="${val}" style="flex:1;padding:8px;border:1px solid #ddd;border-radius:4px;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="removeSpecValue(this)">删除</button>
                    </div>
                `).join('')}
                <button type="button" class="btn btn-secondary btn-sm" onclick="addSpecValue(${specId})">+ 添加规格值</button>
            </div>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', specHtml);
}

// 添加规格值
function addSpecValue(specId) {
    const valuesContainer = document.querySelector(`.spec-values[data-spec-id="${specId}"]`);
    if (!valuesContainer) return;
    
    const valueHtml = `
        <div class="spec-value-item" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;">
            <input type="text" class="spec-value-input" placeholder="规格值（如：红色）" style="flex:1;padding:8px;border:1px solid #ddd;border-radius:4px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="removeSpecValue(this)">删除</button>
        </div>
    `;
    
    const addBtn = valuesContainer.querySelector('button');
    addBtn.insertAdjacentHTML('beforebegin', valueHtml);
}

// 删除规格值
function removeSpecValue(btn) {
    btn.closest('.spec-value-item').remove();
}

// 删除规格组
function removeSpecGroup(specId) {
    const specGroup = document.querySelector(`.spec-group[data-spec-id="${specId}"]`);
    if (specGroup) specGroup.remove();
}

// 获取规格数据
function getSpecsData() {
    const specs = [];
    const specGroups = document.querySelectorAll('.spec-group');
    
    specGroups.forEach(group => {
        const nameInput = group.querySelector('.spec-name');
        const valueInputs = group.querySelectorAll('.spec-value-input');
        const name = nameInput ? nameInput.value.trim() : '';
        
        if (name) {
            const values = Array.from(valueInputs)
                .map(input => input.value.trim())
                .filter(val => val);
            
            if (values.length > 0) {
                specs.push({ name, values });
            }
        }
    });
    
    return specs;
}

// 生成SKU
function generateSKU() {
    return 'SKU' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// 保存商品草稿
function saveProductDraft() {
    // 显示确认弹窗
    if (!confirm('确定要保存为草稿吗？保存后可以在商品管理中继续编辑。')) {
        showToast('已取消保存草稿', 'info', '提示');
        return;
    }
    
    const productData = collectProductData();
    if (!productData) return;
    
    productData.status = 'draft';
    saveProduct(productData, '草稿保存成功');
    showToast('商品草稿保存成功', 'success', '成功');
}

// 提交商品
function submitProduct() {
    // 显示确认弹窗
    if (!confirm('确定要发布商品吗？发布后商品将立即上架销售。')) {
        showToast('已取消发布商品', 'info', '提示');
        return;
    }
    
    const productData = collectProductData();
    if (!productData) return;
    
    // 验证必填项
    if (!productData.name) {
        showToast('请输入商品标题', 'error', '错误');
        return;
    }
    
    if (!productData.category) {
        showToast('请选择商品类目', 'error', '错误');
        return;
    }
    
    // 图片改为非必填，不再验证
    
    if (!productData.originalPrice || productData.originalPrice <= 0) {
        showToast('请输入有效的商品原价', 'error', '错误');
        return;
    }
    
    if (!productData.price || productData.price <= 0) {
        showToast('请输入有效的商品售价', 'error', '错误');
        return;
    }
    
    if (productData.stock === undefined || productData.stock < 0) {
        showToast('请输入有效的库存数量', 'error', '错误');
        return;
    }
    
    productData.status = 'on_sale';
    saveProduct(productData, '商品发布成功');
    showToast('商品发布成功', 'success', '成功');
}

// 收集商品数据
function collectProductData() {
    const productId = document.getElementById('productId').value;
    const name = document.getElementById('productName').value.trim();
    const category = document.getElementById('productCategory').value;
    const originalPriceEl = document.getElementById('productOriginalPrice');
    const originalPrice = originalPriceEl ? (parseFloat(originalPriceEl.value) || 0) : 0;
    const price = parseFloat(document.getElementById('productPrice').value);
    const stock = parseInt(document.getElementById('productStock').value);
    const description = document.getElementById('productDescription').value.trim();
    
    const productData = {
        name,
        category,
        originalPrice,
        price,
        stock,
        description,
        images: uploadedImages,
        specs: getSpecsData(),
        sku: productId ? getMerchantProductById(parseInt(productId))?.sku : generateSKU(),
        sales: productId ? (getMerchantProductById(parseInt(productId))?.sales || 0) : 0
    };
    
    return productData;
}

// 保存商品
function saveProduct(productData, successMessage) {
    const productId = document.getElementById('productId').value;
    
    if (productId) {
        // 更新商品
        const updated = updateMerchantProduct(parseInt(productId), productData);
        if (updated) {
            alert(successMessage);
            // 检查是否有下拉菜单
            const dropdownMenu = document.querySelector('.nav-dropdown-menu');
            if (dropdownMenu) {
                // 下拉菜单模式，切换到商品列表
                switchProductView('list');
            } else {
                // 检查是否有弹窗
                const modal = document.getElementById('productModal');
                if (modal) {
                    // 弹窗模式（兼容旧逻辑）
                    if (typeof closeProductModal === 'function') {
                        closeProductModal();
                    }
                    if (typeof loadProducts === 'function') {
                        loadProducts();
                    }
                } else {
                    // 独立发布页，保存后返回商品列表
                    window.location.href = 'products.html';
                }
            }
        } else {
            alert('保存失败，请重试');
        }
    } else {
        // 添加新商品
        const added = addMerchantProduct(productData);
        if (added) {
            alert(successMessage);
            // 检查是否有下拉菜单
            const dropdownMenu = document.querySelector('.nav-dropdown-menu');
            if (dropdownMenu) {
                // 下拉菜单模式，切换到商品列表
                switchProductView('list');
            } else {
                // 检查是否有弹窗
                const modal = document.getElementById('productModal');
                if (modal) {
                    // 弹窗模式（兼容旧逻辑）
                    if (typeof closeProductModal === 'function') {
                        closeProductModal();
                    }
                    if (typeof loadProducts === 'function') {
                        loadProducts();
                    }
                } else {
                    // 独立发布页，保存后返回商品列表
                    window.location.href = 'products.html';
                }
            }
        } else {
            alert('保存失败，请重试');
        }
    }
}

// 切换商品状态
function toggleProductStatus(id, status) {
    if (!confirm(`确定要${status === 'on_sale' ? '上架' : '下架'}该商品吗？`)) return;
    
    const updated = updateMerchantProduct(id, { status });
    if (updated) {
        alert('操作成功');
        loadProducts();
    } else {
        alert('操作失败，请重试');
    }
}

// 删除商品
function deleteProduct(id) {
    if (!confirm('确定要删除该商品吗？此操作不可恢复！')) return;
    
    deleteMerchantProduct(id);
    alert('删除成功');
    loadProducts();
}

// 商品搜索
function handleProductSearch(event) {
    if (event.key === 'Enter') {
        performProductSearch();
    }
}

function performProductSearch() {
    currentPage = 1;
    renderProducts();
}

// 应用商品筛选
function applyProductFilters() {
    currentPage = 1;
    renderProducts();
}

// 全选/取消全选商品
function toggleSelectAllProducts() {
    const selectAll = document.getElementById('selectAllProducts');
    const checkboxes = document.querySelectorAll('.product-checkbox');
    checkboxes.forEach(cb => cb.checked = selectAll.checked);
}

// ==================== 订单管理 ====================

function initOrdersPage() {
    if (!checkMerchantLogin()) return;
    // 订单管理相关逻辑已在之前的代码中实现
}

// ==================== 售后管理 ====================

function initAftersalesPage() {
    if (!checkMerchantLogin()) return;
    // 售后管理相关逻辑已在之前的代码中实现
}

// ==================== 营销与数据 ====================

function initMarketingPage() {
    if (!checkMerchantLogin()) return;
    // 营销与数据相关逻辑已在之前的代码中实现
}

// ==================== 资金结算 ====================

function initFinancePage() {
    if (!checkMerchantLogin()) return;
    // 资金结算相关逻辑已在之前的代码中实现
}

// ==================== 消息中心 ====================

function initMessagesPage() {
    if (!checkMerchantLogin()) return;
    // 消息中心相关逻辑已在之前的代码中实现
}

// ==================== 店铺设置 ====================

function initSettingsPage() {
    if (!checkMerchantLogin()) return;
    
    // 更新商家名称
    const merchant = getCurrentMerchant();
    if (merchant) {
        const merchantNameEls = document.querySelectorAll('.user-name');
        merchantNameEls.forEach(el => {
            if (el && el.textContent.includes('商家：')) {
                el.textContent = `商家：${merchant.name || merchant.username}`;
            }
        });
    }
    
    // 自动展开店铺设置下拉菜单
    const settingsDropdown = document.querySelector('.nav-item-dropdown');
    if (settingsDropdown) {
        expandDropdown(settingsDropdown);
    }
    
    // 加载店铺信息
    loadShopInfo();
    
    // 加载账户基本信息
    loadAccountBasic();
}

// 获取商家列表
function getMerchants() {
    const merchantsStr = localStorage.getItem('adminMerchants');
    return merchantsStr ? JSON.parse(merchantsStr) : [];
}

// 保存商家列表
function saveMerchants(merchants) {
    localStorage.setItem('adminMerchants', JSON.stringify(merchants));
}

// 切换店铺设置视图（左侧下拉菜单）
function switchSettingsView(viewName, element) {
    // 更新下拉菜单项状态
    document.querySelectorAll('.nav-dropdown-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 如果提供了元素，使用它；否则根据 viewName 查找对应的菜单项
    if (element) {
        element.classList.add('active');
    } else {
        const menuItems = document.querySelectorAll('.nav-dropdown-item');
        menuItems.forEach(item => {
            if (viewName === 'shop' && item.textContent.trim() === '店铺信息') {
                item.classList.add('active');
            } else if (viewName === 'account' && item.textContent.trim() === '账号安全') {
                item.classList.add('active');
            }
        });
    }
    
    // 确保下拉菜单展开并激活主菜单项
    ensureDropdownExpanded();
    
    // 更新视图显示
    document.querySelectorAll('.settings-view').forEach(view => {
        view.classList.remove('active');
    });
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        targetView.classList.add('active');
    }
    
    // 如果切换到账号安全视图，加载账户安全信息
    if (viewName === 'account') {
        loadAccountSecurity();
    }
    
    // 如果切换到店铺信息视图，加载账户基本信息
    if (viewName === 'shop') {
        loadAccountBasic();
    }
}

// 加载店铺信息
function loadShopInfo() {
    const merchant = getCurrentMerchant();
    let shopInfo = null;
    
    // 优先使用按商家ID存储的信息
    if (merchant) {
        const storedInfo = localStorage.getItem('shopInfo_' + merchant.id);
        if (storedInfo) {
            try {
                shopInfo = JSON.parse(storedInfo);
            } catch (e) {
                console.error('解析店铺信息失败', e);
            }
        }
    }
    
    // 如果没有，使用通用存储
    if (!shopInfo && typeof getShopInfo === 'function') {
        shopInfo = getShopInfo();
    }
    
    if (shopInfo) {
        if (shopInfo.name) {
            const nameEl = document.getElementById('shopName');
            if (nameEl) nameEl.value = shopInfo.name;
        }
        if (shopInfo.description) {
            const descEl = document.getElementById('shopDescription');
            if (descEl) descEl.value = shopInfo.description || '';
        }
        if (shopInfo.phone) {
            const phoneEl = document.getElementById('shopPhone');
            if (phoneEl) phoneEl.value = shopInfo.phone || '';
        }
        if (shopInfo.address) {
            const addressEl = document.getElementById('shopAddress');
            if (addressEl) addressEl.value = shopInfo.address || '';
        }
        if (shopInfo.logo) {
            const preview = document.getElementById('shopLogoPreview');
            if (preview) {
                preview.innerHTML = `<div class="uploaded-image-item"><img src="${shopInfo.logo}" alt="店铺Logo"><button type="button" class="remove-image-btn" onclick="removeShopLogo()" title="删除">×</button></div>`;
            }
        }
    }
}

// 保存店铺信息（页面调用）
function saveShopInfoFromPage() {
    const shopInfo = {
        name: document.getElementById('shopName').value.trim(),
        description: document.getElementById('shopDescription').value.trim(),
        phone: document.getElementById('shopPhone').value.trim(),
        address: document.getElementById('shopAddress').value.trim(),
        logo: document.querySelector('#shopLogoPreview img')?.src || ''  // 店铺头像（Logo）
    };
    
    if (!shopInfo.name) {
        alert('请输入店铺名称');
        return;
    }
    
    saveShopInfoToStorage(shopInfo);
    alert('店铺信息保存成功');
}

// 保存店铺信息到本地存储
function saveShopInfoToStorage(shopInfo) {
    const merchant = getCurrentMerchant();
    if (merchant) {
        shopInfo.merchantId = merchant.id;
        localStorage.setItem('shopInfo_' + merchant.id, JSON.stringify(shopInfo));
        // 同时保存到通用存储（兼容旧代码）
        if (typeof saveShopInfo === 'function') {
            saveShopInfo(shopInfo);
        }
    } else {
        // 如果没有登录商家，保存到通用存储
        if (typeof saveShopInfo === 'function') {
            saveShopInfo(shopInfo);
        }
    }
}

// 处理店铺Logo上传
function handleShopLogoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('请上传图片文件');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('shopLogoPreview');
        if (preview) {
            preview.innerHTML = `<div class="uploaded-image-item"><img src="${e.target.result}" alt="店铺Logo"><button type="button" class="remove-image-btn" onclick="removeShopLogo()" title="删除">×</button></div>`;
        }
    };
    reader.readAsDataURL(file);
    
    event.target.value = '';
}

// 删除店铺Logo
function removeShopLogo() {
    const preview = document.getElementById('shopLogoPreview');
    if (preview) {
        preview.innerHTML = '';
    }
}

// 加载账户基本信息（头像、显示名称）
function loadAccountBasic() {
    const merchant = getCurrentMerchant();
    if (!merchant) return;
    
    // 加载显示名称
    const displayNameEl = document.getElementById('accountDisplayName');
    if (displayNameEl) {
        displayNameEl.value = merchant.name || merchant.displayName || '';
    }
    
    // 加载头像
    const avatarImage = document.getElementById('avatarImage');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');
    
    if (merchant.avatar) {
        if (avatarImage) {
            avatarImage.src = merchant.avatar;
            avatarImage.style.display = 'block';
        }
        if (avatarPlaceholder) {
            avatarPlaceholder.style.display = 'none';
        }
        if (removeAvatarBtn) {
            removeAvatarBtn.style.display = 'inline-block';
        }
    } else {
        if (avatarImage) {
            avatarImage.style.display = 'none';
        }
        if (avatarPlaceholder) {
            avatarPlaceholder.style.display = 'flex';
        }
        if (removeAvatarBtn) {
            removeAvatarBtn.style.display = 'none';
        }
    }
}

// 加载账户安全信息（登录账户、密码相关）
function loadAccountSecurity() {
    const merchant = getCurrentMerchant();
    if (!merchant) return;
    
    // 显示当前登录账户
    const currentUsernameDisplay = document.getElementById('currentUsernameDisplay');
    if (currentUsernameDisplay) {
        currentUsernameDisplay.textContent = merchant.username || '-';
    }
    
    // 清空表单
    const usernameForm = document.getElementById('accountUsernameForm');
    if (usernameForm) {
        usernameForm.reset();
    }
    const passwordForm = document.getElementById('accountPasswordForm');
    if (passwordForm) {
        passwordForm.reset();
    }
}

// 处理账户头像上传
function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('请上传图片文件');
        return;
    }
    
    // 检查文件大小（2MB）
    if (file.size > 2 * 1024 * 1024) {
        alert('图片大小不能超过 2MB');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const avatarImage = document.getElementById('avatarImage');
        const avatarPlaceholder = document.getElementById('avatarPlaceholder');
        const removeAvatarBtn = document.getElementById('removeAvatarBtn');
        
        if (avatarImage) {
            avatarImage.src = e.target.result;
            avatarImage.style.display = 'block';
        }
        if (avatarPlaceholder) {
            avatarPlaceholder.style.display = 'none';
        }
        if (removeAvatarBtn) {
            removeAvatarBtn.style.display = 'inline-block';
        }
    };
    reader.readAsDataURL(file);
    
    event.target.value = '';
}

// 删除账户头像
function removeAvatar() {
    const avatarImage = document.getElementById('avatarImage');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');
    
    if (avatarImage) {
        avatarImage.src = '';
        avatarImage.style.display = 'none';
    }
    if (avatarPlaceholder) {
        avatarPlaceholder.style.display = 'flex';
    }
    if (removeAvatarBtn) {
        removeAvatarBtn.style.display = 'none';
    }
}

// 保存账户基本信息（账户头像、显示名称）
function saveAccountBasic() {
    const merchant = getCurrentMerchant();
    if (!merchant) {
        alert('未找到商家信息');
        return;
    }
    
    const displayNameEl = document.getElementById('accountDisplayName');
    const avatarImage = document.getElementById('avatarImage');
    
    const newDisplayName = displayNameEl ? displayNameEl.value.trim() : '';
    const accountAvatar = avatarImage && avatarImage.style.display !== 'none' ? avatarImage.src : '';
    
    // 获取商家列表
    const merchants = getMerchants();
    const currentMerchant = merchants.find(m => m.id === merchant.id);
    
    if (!currentMerchant) {
        alert('未找到商家信息');
        return;
    }
    
    // 更新显示名称
    if (newDisplayName) {
        currentMerchant.name = newDisplayName;
        currentMerchant.displayName = newDisplayName;
    }
    
    // 更新账户头像（与店铺Logo分开存储）
    currentMerchant.avatar = accountAvatar;
    
    // 保存商家列表
    saveMerchants(merchants);
    
    // 更新当前登录的商家信息
    const updatedMerchant = {
        ...merchant,
        name: newDisplayName || merchant.name,
        avatar: accountAvatar  // 账户头像
    };
    setCurrentMerchant(updatedMerchant);
    
    alert('账户基本信息保存成功');
}

// 修改登录账户（用户名）
function changeUsername() {
    const merchant = getCurrentMerchant();
    if (!merchant) {
        alert('未找到商家信息');
        return;
    }
    
    const newUsernameEl = document.getElementById('accountUsername');
    const verifyPasswordEl = document.getElementById('usernameVerifyPassword');
    
    const newUsername = newUsernameEl ? newUsernameEl.value.trim() : '';
    const verifyPassword = verifyPasswordEl ? verifyPasswordEl.value : '';
    
    if (!newUsername) {
        alert('请输入新的登录账户名');
        return;
    }
    
    // 验证用户名格式（3-20个字符，支持字母、数字、下划线）
    if (newUsername.length < 3 || newUsername.length > 20) {
        alert('用户名长度为 3-20 个字符');
        return;
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(newUsername)) {
        alert('用户名只能包含字母、数字和下划线');
        return;
    }
    
    if (!verifyPassword) {
        alert('请输入当前密码以验证身份');
        return;
    }
    
    // 获取商家列表
    const merchants = getMerchants();
    const currentMerchant = merchants.find(m => m.id === merchant.id);
    
    if (!currentMerchant) {
        alert('未找到商家信息');
        return;
    }
    
    // 验证当前密码
    if (currentMerchant.password !== verifyPassword) {
        alert('当前密码错误');
        return;
    }
    
    // 检查新用户名是否重复
    if (newUsername !== merchant.username) {
        const exists = merchants.find(m => m.username === newUsername && m.id !== merchant.id);
        if (exists) {
            alert('该用户名已被占用，请更换后重试');
            return;
        }
        
        // 更新用户名
        currentMerchant.username = newUsername;
        
        // 保存商家列表
        saveMerchants(merchants);
        
        // 更新当前登录的商家信息
        const updatedMerchant = {
            ...merchant,
            username: newUsername
        };
        setCurrentMerchant(updatedMerchant);
        
        // 更新显示
        const currentUsernameDisplay = document.getElementById('currentUsernameDisplay');
        if (currentUsernameDisplay) {
            currentUsernameDisplay.textContent = newUsername;
        }
        
        // 清空表单
        if (newUsernameEl) newUsernameEl.value = '';
        if (verifyPasswordEl) verifyPasswordEl.value = '';
        
        alert('登录账户修改成功，请使用新账户名登录');
    } else {
        alert('新用户名与当前用户名相同，无需修改');
    }
}

// 修改密码
function changePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        alert('请填写完整的密码信息');
        return;
    }
    
    if (newPassword.length < 6) {
        alert('新密码长度至少6位');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        alert('两次输入的新密码不一致');
        return;
    }
    
    const merchant = getCurrentMerchant();
    if (!merchant) {
        alert('未找到商家信息');
        return;
    }
    
    // 验证当前密码
    const merchants = getMerchants();
    const currentMerchant = merchants.find(m => m.id === merchant.id);
    if (!currentMerchant || currentMerchant.password !== currentPassword) {
        alert('当前密码错误');
        return;
    }
    
    // 更新密码
    currentMerchant.password = newPassword;
    saveMerchants(merchants);
    
    alert('密码修改成功');
    document.getElementById('accountPasswordForm').reset();
}

// 兼容旧函数名
function switchSettingsTab(tabName) {
    switchSettingsView(tabName);
}

// ==================== 退出登录 ====================

function logout() {
    handleMerchantLogout();
}

// ==================== 密码输入框优化 ====================

// 切换密码显示/隐藏
function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    if (input.type === 'password') {
        input.type = 'text';
        button.classList.add('active');
    } else {
        input.type = 'password';
        button.classList.remove('active');
    }
}

// 检测密码强度
function checkPasswordStrength(password) {
    const strengthEl = document.getElementById('passwordStrength');
    const fillEl = document.getElementById('passwordStrengthFill');
    const textEl = document.getElementById('passwordStrengthText');
    
    if (!strengthEl || !fillEl || !textEl) return;
    
    if (!password || password.length === 0) {
        strengthEl.classList.remove('show');
        return;
    }
    
    strengthEl.classList.add('show');
    
    let strength = 0;
    let strengthText = '';
    let strengthClass = '';
    
    // 长度检查
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    
    // 复杂度检查
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;
    
    // 根据强度设置样式
    if (strength <= 2) {
        strengthClass = 'weak';
        strengthText = '密码强度：弱（建议使用字母、数字和特殊字符）';
    } else if (strength <= 4) {
        strengthClass = 'medium';
        strengthText = '密码强度：中等（建议添加大写字母或特殊字符）';
    } else {
        strengthClass = 'strong';
        strengthText = '密码强度：强（密码安全性良好）';
    }
    
    // 更新UI
    fillEl.className = 'password-strength-fill ' + strengthClass;
    textEl.className = 'password-strength-text ' + strengthClass;
    textEl.textContent = strengthText;
}

