// 购物车相关功能

// 获取购物车
function getCart() {
    const cartStr = localStorage.getItem('cart');
    return cartStr ? JSON.parse(cartStr) : [];
}

// 保存购物车
function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// 清空购物车
function clearCart() {
    localStorage.removeItem('cart');
}

// 添加商品到购物车
function addToCart(productId, quantity = 1, selectedSpecs = {}) {
    const cart = getCart();
    const product = getProductById(productId);
    
    if (!product) {
        return { success: false, message: '商品不存在' };
    }

    // 检查商品是否已在购物车中（相同规格）
    const specKey = JSON.stringify(selectedSpecs);
    const existingItem = cart.find(item => 
        item.productId === productId && 
        JSON.stringify(item.selectedSpecs) === specKey
    );

    if (existingItem) {
        // 如果已存在，增加数量
        existingItem.quantity += quantity;
    } else {
        // 如果不存在，添加新项
        cart.push({
            id: Date.now(),
            productId,
            quantity,
            selectedSpecs,
            addedAt: new Date().toISOString()
        });
    }

    saveCart(cart);
    updateCartCount();
    return { success: true, message: '已添加到购物车' };
}

// 从购物车移除商品
function removeFromCart(cartItemId) {
    const cart = getCart();
    const newCart = cart.filter(item => item.id !== cartItemId);
    saveCart(newCart);
    updateCartCount();
    return newCart;
}

// 更新购物车商品数量
function updateCartItemQuantity(cartItemId, quantity) {
    const cart = getCart();
    const item = cart.find(item => item.id === cartItemId);
    
    if (item) {
        if (quantity <= 0) {
            return removeFromCart(cartItemId);
        }
        item.quantity = quantity;
        saveCart(cart);
        updateCartCount();
    }
    
    return cart;
}

// 获取购物车商品总数
function getCartTotalCount() {
    const cart = getCart();
    return cart.reduce((total, item) => total + item.quantity, 0);
}

// 更新购物车数量显示
function updateCartCount() {
    const cartCountEls = document.querySelectorAll('#cartCount');
    const count = getCartTotalCount();
    cartCountEls.forEach(el => {
        if (el) {
            el.textContent = count;
            el.style.display = count > 0 ? 'flex' : 'none';
        }
    });
}

// 获取购物车总价
function getCartTotalPrice(selectedItems = null) {
    const cart = getCart();
    const itemsToCalculate = selectedItems || cart;
    
    return itemsToCalculate.reduce((total, cartItem) => {
        const product = getProductById(cartItem.productId);
        if (product) {
            return total + (product.price * cartItem.quantity);
        }
        return total;
    }, 0);
}

// 获取选中的购物车商品
function getSelectedCartItems() {
    const cart = getCart();
    return cart.filter(item => item.selected);
}

// 切换购物车商品选中状态
function toggleCartItemSelection(cartItemId) {
    const cart = getCart();
    const item = cart.find(item => item.id === cartItemId);
    
    if (item) {
        item.selected = !item.selected;
        saveCart(cart);
    }
    
    return cart;
}

// 切换全选
function toggleSelectAllCartItems(selectAll) {
    const cart = getCart();
    cart.forEach(item => {
        item.selected = selectAll;
    });
    saveCart(cart);
    return cart;
}

// 删除选中的购物车商品
function deleteSelectedCartItems() {
    const cart = getCart();
    const newCart = cart.filter(item => !item.selected);
    saveCart(newCart);
    updateCartCount();
    return newCart;
}

// 页面加载时更新购物车数量
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', function() {
        updateCartCount();
    });
}


