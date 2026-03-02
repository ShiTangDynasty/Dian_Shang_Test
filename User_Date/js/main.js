// 主要功能逻辑

// ==================== 通用功能 ====================

// 搜索输入处理
let searchTimeout;
function handleSearchInput(event) {
    const input = event.target;
    const keyword = input.value.trim();
    const suggestionsEl = document.getElementById('searchSuggestions');
    
    if (!suggestionsEl) return;

    clearTimeout(searchTimeout);
    
    if (keyword.length === 0) {
        suggestionsEl.classList.remove('show');
        return;
    }

    searchTimeout = setTimeout(() => {
        const suggestions = getSearchSuggestions(keyword);
        if (suggestions.length > 0) {
            // 高亮关键词
            suggestionsEl.innerHTML = suggestions.map(suggestion => {
                const highlighted = suggestion.replace(
                    new RegExp(keyword, 'gi'),
                    match => `<strong style="color: var(--primary-color);">${match}</strong>`
                );
                return `<div class="suggestion-item" onclick="selectSuggestion('${suggestion}')">${highlighted}</div>`;
            }).join('');
            suggestionsEl.classList.add('show');
        } else {
            suggestionsEl.classList.remove('show');
        }
    }, 300);

    // 按Enter键搜索
    if (event.key === 'Enter') {
        performSearch();
    }
}

// 显示搜索面板
function showSearchPanel() {
    const panel = document.getElementById('searchPanel');
    const input = document.getElementById('searchInput');
    if (panel && input && input.value.trim() === '') {
        panel.classList.add('show');
        loadHotSearchTags();
        loadSearchHistory();
    }
}

// 隐藏搜索面板
function hideSearchPanel() {
    // 延迟隐藏，以便点击事件能够触发
    setTimeout(() => {
        const panel = document.getElementById('searchPanel');
        if (panel) {
            panel.classList.remove('show');
        }
    }, 200);
}

// 加载热门搜索词
function loadHotSearchTags() {
    const container = document.getElementById('hotSearchTags');
    if (!container) return;
    
    const hotKeywords = getHotSearchKeywords();
    container.innerHTML = hotKeywords.map(keyword => 
        `<span class="hot-search-tag" onclick="searchHotKeyword('${keyword}')">${keyword}</span>`
    ).join('');
}

// 搜索热门关键词
function searchHotKeyword(keyword) {
    const input = document.getElementById('searchInput');
    if (input) {
        input.value = keyword;
    }
    saveSearchHistory(keyword);
    performSearch();
}

// 保存搜索历史
function saveSearchHistory(keyword) {
    if (!keyword || keyword.trim() === '') return;
    
    let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    // 移除重复项
    history = history.filter(item => item !== keyword);
    // 添加到开头
    history.unshift(keyword);
    // 最多保存10条
    history = history.slice(0, 10);
    localStorage.setItem('searchHistory', JSON.stringify(history));
}

// 加载搜索历史
function loadSearchHistory() {
    const section = document.getElementById('searchHistorySection');
    const list = document.getElementById('searchHistoryList');
    if (!section || !list) return;
    
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    
    if (history.length === 0) {
        section.style.display = 'none';
        return;
    }
    
    section.style.display = 'block';
    list.innerHTML = history.map(keyword => `
        <div class="search-history-item">
            <span class="history-keyword" onclick="searchHotKeyword('${keyword}')">${keyword}</span>
            <span class="history-delete" onclick="deleteSearchHistory('${keyword}', event)">删除</span>
        </div>
    `).join('');
}

// 删除搜索历史
function deleteSearchHistory(keyword, event) {
    event.stopPropagation();
    let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    history = history.filter(item => item !== keyword);
    localStorage.setItem('searchHistory', JSON.stringify(history));
    loadSearchHistory();
}

// 清除所有搜索历史
function clearSearchHistory(event) {
    event.stopPropagation();
    if (confirm('确定要清除所有搜索历史吗？')) {
        localStorage.removeItem('searchHistory');
        loadSearchHistory();
        showToast('搜索历史已清除', 'success', '提示');
    }
}

// 选择搜索建议
function selectSuggestion(suggestion) {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.value = suggestion;
    }
    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl) {
        suggestionsEl.classList.remove('show');
    }
    performSearch();
}

// 执行搜索
function performSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    const keyword = searchInput.value.trim();
    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl) {
        suggestionsEl.classList.remove('show');
    }

    if (keyword) {
        showToast(`正在搜索"${keyword}"...`, 'info', '搜索中');
        setTimeout(() => {
            window.location.href = `search.html?keyword=${encodeURIComponent(keyword)}`;
        }, 300);
    } else {
        showToast('正在跳转到搜索页面...', 'info', '提示');
        setTimeout(() => {
            window.location.href = 'search.html';
        }, 300);
    }
}

// 跳转到分类
function goToCategory(category) {
    const categoryNames = {
        'electronics': '电子产品',
        'clothing': '服装',
        'food': '食品',
        'books': '图书',
        'home': '家居'
    };
    const categoryName = categoryNames[category] || category;
    showToast(`正在跳转到${categoryName}分类...`, 'info', '跳转中');
    setTimeout(() => {
        window.location.href = `category.html?cat=${category}`;
    }, 300);
}

// 渲染商品卡片
function renderProductCard(product) {
    const hasDiscount = product.originalPrice && product.originalPrice > product.price;
    const discountPercent = hasDiscount ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
    const hasImages = product.images && product.images.length > 0;
    const imageUrl = hasImages ? product.images[0] : 'https://via.placeholder.com/220x220?text=商品图片';
    
    return `
        <div class="product-card" onclick="goToProductDetail(${product.id})">
            <div class="product-image-wrapper">
                ${hasDiscount ? `<span class="discount-badge">-${discountPercent}%</span>` : ''}
                <img src="${imageUrl}" alt="${product.name}" class="product-image" 
                     onerror="this.src='https://via.placeholder.com/220x220?text=商品图片'">
            </div>
            <div class="product-info">
                <div class="product-name" title="${product.name}">${product.name}</div>
                <div class="product-price-wrapper">
                    <span class="product-price">¥${product.price.toFixed(2)}</span>
                    ${hasDiscount ? `<span class="product-original-price">¥${product.originalPrice.toFixed(2)}</span>` : ''}
                </div>
                <div class="product-sales">已售${product.sales || 0}件 | ${product.reviews || 0}条评价</div>
            </div>
        </div>
    `;
}

// 跳转到商品详情
function goToProductDetail(productId) {
    const product = getProductById(productId);
    if (product) {
        showToast(`正在查看"${product.name}"...`, 'info', '跳转中');
    }
    setTimeout(() => {
        window.location.href = `product-detail.html?id=${productId}`;
    }, 300);
}

// 返回上一级
function goBack() {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = 'index.html';
    }
}

// ==================== 首页功能 ====================

// Banner轮播
let currentSlideIndex = 0;

function currentSlide(n) {
    currentSlideIndex = n - 1;
    showSlide(currentSlideIndex);
    const slideTexts = ['春季大促销', '新品上市', '会员专享', '爆款推荐', '限时秒杀'];
    if (slideTexts[n - 1]) {
        showToast(`已切换到"${slideTexts[n - 1]}"活动`, 'info', 'Banner切换');
    }
}

function showSlide(n) {
    const slides = document.querySelectorAll('.banner-item');
    const dots = document.querySelectorAll('.dot');
    
    if (slides.length === 0) return;

    if (n >= slides.length) {
        currentSlideIndex = 0;
    }
    if (n < 0) {
        currentSlideIndex = slides.length - 1;
    }

    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));

    slides[currentSlideIndex].classList.add('active');
    if (dots[currentSlideIndex]) {
        dots[currentSlideIndex].classList.add('active');
    }
}

function nextSlide() {
    const slides = document.querySelectorAll('.banner-item');
    if (slides.length === 0) return;
    currentSlideIndex = (currentSlideIndex + 1) % slides.length;
    showSlide(currentSlideIndex);
}

function prevSlide() {
    const slides = document.querySelectorAll('.banner-item');
    if (slides.length === 0) return;
    currentSlideIndex = (currentSlideIndex - 1 + slides.length) % slides.length;
    showSlide(currentSlideIndex);
}

// 首页筛选和排序
let homeFilterCategory = '';
let homeFilterPrice = '';
let homeSortType = 'recommended';

// 应用首页筛选
function applyHomeFilters() {
    const categoryFilter = document.getElementById('categoryFilter');
    const priceFilter = document.getElementById('priceFilter');
    const sortFilter = document.getElementById('sortFilter');
    
    homeFilterCategory = categoryFilter ? categoryFilter.value : '';
    homeFilterPrice = priceFilter ? priceFilter.value : '';
    homeSortType = sortFilter ? sortFilter.value : 'recommended';
    
    loadHomeProducts();
}

// 加载首页商品（优先从后端获取，失败时回退本地模拟数据）
async function loadHomeProducts() {
    const recommendedProductsEl = document.getElementById('recommendedProducts');
    const skeletonEl = document.getElementById('productsSkeleton');
    
    if (!recommendedProductsEl) return;
    
    // 显示骨架屏
    if (skeletonEl) {
        skeletonEl.style.display = 'grid';
    }
    recommendedProductsEl.innerHTML = '';
    
    try {
        // 将前端筛选条件映射到后端查询参数
        const params = {
            page: 1,
            limit: 20
        };

        if (homeFilterCategory) {
            // 映射前端分类到后端 category_id（这里假设后端已有对应分类，可按需调整）
            // 简单约定：前端的 category 字符串通过配置映射到具体 ID
            const categoryMap = {
                electronics: 1,
                clothing: 2,
                food: 3,
                books: 4,
                home: 5
            };
            const mappedId = categoryMap[homeFilterCategory];
            if (mappedId) {
                params.category_id = mappedId;
            }
        }

        // 价格区间映射
        if (homeFilterPrice) {
            const [min, max] = homeFilterPrice.split('-');
            if (min) params.min_price = min;
            if (max) params.max_price = max;
        }

        // 排序映射
        switch (homeSortType) {
            case 'sales':
                params.sort_by = 'sales';
                params.order = 'DESC';
                break;
            case 'price-asc':
                params.sort_by = 'price';
                params.order = 'ASC';
                break;
            case 'price-desc':
                params.sort_by = 'price';
                params.order = 'DESC';
                break;
            case 'rating':
                params.sort_by = 'rating';
                params.order = 'DESC';
                break;
            case 'newest':
                params.sort_by = 'created_at';
                params.order = 'DESC';
                break;
            default:
                params.sort_by = 'created_at';
                params.order = 'DESC';
        }

        let products = [];

        if (typeof getProductsListAPI === 'function') {
            const res = await getProductsListAPI(params);
            if (res && res.success && res.data && Array.isArray(res.data.products)) {
                // 将后端返回的字段映射到前端需要的结构
                products = res.data.products.map(p => {
                    let images = [];
                    if (p.images) {
                        try {
                            images = Array.isArray(p.images) ? p.images : JSON.parse(p.images || '[]');
                        } catch (e) {
                            images = [];
                        }
                    }
                    const specs = (() => {
                        if (!p.specs) return undefined;
                        try {
                            return typeof p.specs === 'object' ? p.specs : JSON.parse(p.specs || '{}');
                        } catch (e) {
                            return undefined;
                        }
                    })();

                    return {
                        id: p.id,
                        name: p.name,
                        subtitle: p.subtitle || '',
                        price: Number(p.price || 0),
                        originalPrice: p.original_price != null ? Number(p.original_price) : null,
                        category: homeFilterCategory || '',
                        images: images.length > 0 ? images : ['https://via.placeholder.com/220x220?text=商品图片'],
                        stock: p.stock != null ? p.stock : 0,
                        sales: p.sales != null ? p.sales : 0,
                        reviews: p.reviews_count != null ? p.reviews_count : 0,
                        rating: p.rating != null ? Number(p.rating) : 0,
                        description: p.description || '',
                        specs: specs
                    };
                });
            }
        }

        // 后端没有数据或请求失败时，回退到本地模拟数据
        if (!products || products.length === 0) {
            let fallbackProducts = getAllProducts();

            if (homeFilterCategory) {
                fallbackProducts = getProductsByCategory(homeFilterCategory);
            }
            if (homeFilterPrice) {
                fallbackProducts = filterProductsByPrice(fallbackProducts, homeFilterPrice);
            }
            if (homeSortType === 'recommended') {
                fallbackProducts = getRecommendedProducts(fallbackProducts, 20);
            } else {
                fallbackProducts = sortProducts(fallbackProducts, homeSortType);
            }

            products = fallbackProducts;
        }

        // 隐藏骨架屏
        if (skeletonEl) {
            skeletonEl.style.display = 'none';
        }

        // 渲染商品
        if (!products || products.length === 0) {
            recommendedProductsEl.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">暂无商品</div>';
        } else {
            recommendedProductsEl.innerHTML = products.map(product =>
                renderProductCard(product)
            ).join('');
        }
    } catch (error) {
        console.error('加载首页商品失败:', error);

        // 请求出错时隐藏骨架屏并提示
        if (skeletonEl) {
            skeletonEl.style.display = 'none';
        }
        showToast('加载商品失败，已使用本地数据', 'warning', '提示');

        // 回退到本地模拟数据
        let products = getAllProducts();
        if (homeFilterCategory) {
            products = getProductsByCategory(homeFilterCategory);
        }
        if (homeFilterPrice) {
            products = filterProductsByPrice(products, homeFilterPrice);
        }
        if (homeSortType === 'recommended') {
            products = getRecommendedProducts(products, 20);
        } else {
            products = sortProducts(products, homeSortType);
        }

        recommendedProductsEl.innerHTML = products.map(product =>
            renderProductCard(product)
        ).join('');
    }
}

// 初始化首页
function initHomePage() {
    // 加载热门搜索词
    loadHotSearchTags();
    
    // 加载推荐商品
    loadHomeProducts();
    
    // 启动Banner自动轮播
    setInterval(nextSlide, 3000);
    
    // 监听滚动事件
    window.addEventListener('scroll', handleScroll);
    
    // 初始化导航栏状态
    handleScroll();
    
    // 阻止搜索面板的点击事件冒泡
    const searchPanel = document.getElementById('searchPanel');
    if (searchPanel) {
        searchPanel.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    }
}

// ==================== 分类页面功能 ====================

let currentCategoryId = '';
let currentSubcategoryId = '';
let categoryProducts = [];

// 初始化分类页面
function initCategoryPage() {
    const urlParams = new URLSearchParams(window.location.search);
    currentCategoryId = urlParams.get('cat') || 'electronics';
    currentSubcategoryId = urlParams.get('subcat') || '';
    
    // 加载分类导航
    loadCategoryNav();
    
    // 加载商品
    loadCategoryProducts();
    
    // 更新面包屑
    updateBreadcrumb();
    
    // 加载热门搜索词
    loadHotSearchTags();
}

// 加载分类导航
function loadCategoryNav() {
    const navEl = document.getElementById('categoryNav');
    if (!navEl) return;
    
    const categories = getAllCategories();
    navEl.innerHTML = categories.map(category => {
        const isActive = category.id === currentCategoryId;
        const hasSubcategories = category.subcategories && category.subcategories.length > 0;
        const isExpanded = isActive && hasSubcategories;
        
        let subnavHTML = '';
        if (hasSubcategories) {
            subnavHTML = `
                <div class="category-subnav" style="max-height: ${isExpanded ? '500px' : '0'};" onclick="event.stopPropagation()">
                    ${category.subcategories.map(subcat => {
                        const isSubActive = currentSubcategoryId === subcat.id;
                        return `
                            <div class="category-subnav-item ${isSubActive ? 'active' : ''}" 
                                 onclick="selectSubcategory('${category.id}', '${subcat.id}', event)">
                                ${subcat.name}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
        
        return `
            <div class="category-nav-item ${isActive ? 'active' : ''} ${isExpanded ? 'expanded' : ''}">
                <div class="category-nav-item-main" onclick="selectCategory('${category.id}')">
                    <div class="category-nav-item-name">
                        <span class="category-nav-item-icon">${category.icon}</span>
                        <span>${category.name}</span>
                    </div>
                    ${hasSubcategories ? '<span class="category-nav-item-arrow">▶</span>' : ''}
                </div>
                ${subnavHTML}
            </div>
        `;
    }).join('');
}

// 选择分类
function selectCategory(categoryId) {
    currentCategoryId = categoryId;
    currentSubcategoryId = '';
    
    // 更新URL
    window.history.pushState({}, '', `category.html?cat=${categoryId}`);
    
    // 重新加载导航和商品
    loadCategoryNav();
    loadCategoryProducts();
    updateBreadcrumb();
    
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 选择子分类
function selectSubcategory(categoryId, subcategoryId, event) {
    // 阻止事件冒泡
    if (event) {
        event.stopPropagation();
    }
    
    currentCategoryId = categoryId;
    currentSubcategoryId = subcategoryId;
    
    // 更新URL
    window.history.pushState({}, '', `category.html?cat=${categoryId}&subcat=${subcategoryId}`);
    
    // 重新加载导航和商品
    loadCategoryNav();
    loadCategoryProducts();
    updateBreadcrumb();
    
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 加载分类商品
function loadCategoryProducts() {
    const productsEl = document.getElementById('categoryProducts');
    const skeletonEl = document.getElementById('productsSkeleton');
    const emptyEl = document.getElementById('emptyState');
    
    if (!productsEl) return;
    
    // 显示骨架屏
    if (skeletonEl) {
        skeletonEl.style.display = 'grid';
    }
    productsEl.innerHTML = '';
    if (emptyEl) {
        emptyEl.style.display = 'none';
    }
    
    // 模拟加载延迟
    setTimeout(() => {
        let products = getProductsByCategory(currentCategoryId);
        
        // 应用价格筛选
        const priceFilter = document.getElementById('priceFilter');
        if (priceFilter && priceFilter.value) {
            products = filterProductsByPrice(products, priceFilter.value);
        }
        
        // 应用排序
        const sortFilter = document.getElementById('sortFilter');
        if (sortFilter && sortFilter.value) {
            if (sortFilter.value === 'recommended') {
                products = getRecommendedProducts(products, 50);
            } else {
                products = sortProducts(products, sortFilter.value);
            }
        } else {
            products = getRecommendedProducts(products, 50);
        }
        
        categoryProducts = products;
        
        // 隐藏骨架屏
        if (skeletonEl) {
            skeletonEl.style.display = 'none';
        }
        
        // 更新商品数量
        const countEl = document.getElementById('productCount');
        if (countEl) {
            countEl.textContent = `共找到 ${products.length} 件商品`;
        }
        
        // 渲染商品
        if (products.length === 0) {
            productsEl.innerHTML = '';
            if (emptyEl) {
                emptyEl.style.display = 'block';
            }
        } else {
            productsEl.innerHTML = products.map(product => 
                renderProductCard(product)
            ).join('');
        }
    }, 500);
}

// 应用分类筛选
function applyCategoryFilters() {
    loadCategoryProducts();
}

// 更新面包屑
function updateBreadcrumb() {
    const category = getCategoryById(currentCategoryId);
    if (!category) return;
    
    const breadcrumbCategoryEl = document.getElementById('breadcrumbCategory');
    const breadcrumbSubcategoryEl = document.getElementById('breadcrumbSubcategory');
    const breadcrumbSubcategoryNameEl = document.getElementById('breadcrumbSubcategoryName');
    
    if (breadcrumbCategoryEl) {
        breadcrumbCategoryEl.textContent = category.name;
    }
    
    if (currentSubcategoryId && category.subcategories) {
        const subcategory = category.subcategories.find(sub => sub.id === currentSubcategoryId);
        if (subcategory && breadcrumbSubcategoryEl && breadcrumbSubcategoryNameEl) {
            breadcrumbSubcategoryEl.style.display = 'inline';
            breadcrumbSubcategoryNameEl.textContent = subcategory.name;
        }
    } else {
        if (breadcrumbSubcategoryEl) {
            breadcrumbSubcategoryEl.style.display = 'none';
        }
    }
}

// ==================== 搜索页功能 ====================

let currentProducts = [];
let currentPage = 1;
const itemsPerPage = 12;
let currentSort = '';
let currentCategory = '';

// 初始化搜索页
function initSearchPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const keyword = urlParams.get('keyword') || '';
    const category = urlParams.get('category') || '';

    // 设置搜索框值
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.value = keyword;
    }

    // 设置分类筛选
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.value = category;
        currentCategory = category;
    }

    // 加载商品
    loadSearchResults(keyword, category);
}

// 加载搜索结果
function loadSearchResults(keyword = '', category = '') {
    let products;
    
    if (keyword) {
        products = searchProducts(keyword);
    } else if (category) {
        products = getProductsByCategory(category);
    } else {
        products = getAllProducts();
    }

    currentProducts = products;
    currentPage = 1;
    renderSearchResults();
    updateResultsCount();
}

// 渲染搜索结果
function renderSearchResults() {
    const resultsEl = document.getElementById('searchResults');
    if (!resultsEl) return;

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageProducts = currentProducts.slice(start, end);

    if (pageProducts.length === 0) {
        resultsEl.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">暂无商品</div>';
        return;
    }

    resultsEl.innerHTML = pageProducts.map(product => 
        renderProductCard(product)
    ).join('');

    renderPagination();
}

// 渲染分页
function renderPagination() {
    const paginationEl = document.getElementById('pagination');
    if (!paginationEl) return;

    const totalPages = Math.ceil(currentProducts.length / itemsPerPage);
    
    if (totalPages <= 1) {
        paginationEl.innerHTML = '';
        return;
    }

    let paginationHTML = '';
    
    // 上一页按钮
    paginationHTML += `<button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>上一页</button>`;

    // 页码按钮
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            paginationHTML += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += `<span>...</span>`;
        }
    }

    // 下一页按钮
    paginationHTML += `<button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>下一页</button>`;

    paginationEl.innerHTML = paginationHTML;
}

// 跳转页面
function goToPage(page) {
    const totalPages = Math.ceil(currentProducts.length / itemsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    renderSearchResults();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 更新结果数量
function updateResultsCount() {
    const resultsCountEl = document.getElementById('resultsCount');
    if (resultsCountEl) {
        resultsCountEl.textContent = `共找到 ${currentProducts.length} 件商品`;
    }

    const resultsTitleEl = document.getElementById('resultsTitle');
    if (resultsTitleEl) {
        const urlParams = new URLSearchParams(window.location.search);
        const keyword = urlParams.get('keyword');
        if (keyword) {
            resultsTitleEl.textContent = `搜索"${keyword}"的结果`;
        } else {
            resultsTitleEl.textContent = '所有商品';
        }
    }
}

// 排序商品
function sortProducts(sortType) {
    currentSort = sortType;
    // 使用内联排序逻辑
    const sorted = [...currentProducts];
    switch(sortType) {
        case 'price':
            currentProducts = sorted.sort((a, b) => a.price - b.price);
            break;
        case 'sales':
            currentProducts = sorted.sort((a, b) => b.sales - a.sales);
            break;
        case 'newest':
            currentProducts = sorted.sort((a, b) => b.id - a.id);
            break;
        default:
            break;
    }
    currentPage = 1;
    renderSearchResults();
    
    // 更新排序按钮状态
    document.querySelectorAll('.sort-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    if (event && event.target) {
        event.target.classList.add('active');
    }
}

// 应用筛选
function applyFilters() {
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        currentCategory = categoryFilter.value;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const keyword = urlParams.get('keyword') || '';

    loadSearchResults(keyword, currentCategory);
}

// ==================== 商品详情页功能 ====================

let currentProduct = null;
let selectedSpecs = {};
let currentQuantity = 1;
let currentImageIndex = 0;

// 初始化商品详情页
function initProductDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        window.location.href = 'index.html';
        return;
    }

    const product = getProductById(parseInt(productId));
    if (!product) {
        window.location.href = 'index.html';
        return;
    }

    currentProduct = product;
    loadProductDetail(product);
}

// 加载商品详情
function loadProductDetail(product) {
    // 设置标题
    const titleEl = document.getElementById('productTitle');
    if (titleEl) titleEl.textContent = product.name;

    // 设置面包屑中的商品名
    const pathNameEl = document.getElementById('detailProductNamePath');
    if (pathNameEl) pathNameEl.textContent = product.name;

    const subtitleEl = document.getElementById('productSubtitle');
    if (subtitleEl) subtitleEl.textContent = product.subtitle;

    // 设置价格
    const priceEl = document.getElementById('productPrice');
    if (priceEl) priceEl.textContent = product.price.toFixed(2);

    // 设置原价（如果有）
    const originalPriceRow = document.getElementById('originalPriceRow');
    const originalPriceEl = document.getElementById('productOriginalPrice');
    const discountInfoEl = document.getElementById('discountInfo');
    if (product.originalPrice && product.originalPrice > product.price) {
        if (originalPriceRow) originalPriceRow.style.display = 'flex';
        if (originalPriceEl) {
            originalPriceEl.textContent = `¥${product.originalPrice.toFixed(2)}`;
        }
        if (discountInfoEl) {
            const discountPercent = Math.round((1 - product.price / product.originalPrice) * 100);
            discountInfoEl.textContent = `省¥${(product.originalPrice - product.price).toFixed(2)} (${discountPercent}%折扣)`;
        }
    } else {
        if (originalPriceRow) originalPriceRow.style.display = 'none';
    }

    // 设置评分和标签
    const ratingEl = document.getElementById('productRating');
    const ratingStarsEl = document.getElementById('productRatingStars');
    const ratingPercentEl = document.getElementById('ratingPercent');
    if (ratingEl) {
        ratingEl.textContent = (product.rating || 0).toFixed(1);
    }
    if (ratingStarsEl && product.rating) {
        const fullStars = Math.floor(product.rating);
        const hasHalfStar = product.rating % 1 >= 0.5;
        ratingStarsEl.innerHTML = '★'.repeat(fullStars) + (hasHalfStar ? '☆' : '') + '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
    }
    if (ratingPercentEl && product.rating) {
        const percent = Math.round((product.rating / 5) * 100);
        ratingPercentEl.textContent = percent;
    }

    // 设置商品标签
    const tagsEl = document.getElementById('productTags');
    if (tagsEl) {
        const tags = [];
        if (product.originalPrice && product.originalPrice > product.price) {
            tags.push({ text: '限时特价', type: 'hot' });
        }
        if (product.stock > 100) {
            tags.push({ text: '现货充足', type: 'stock' });
        }
        if (product.rating >= 4.5) {
            tags.push({ text: '好评如潮', type: 'rating' });
        }
        if (product.sales > 1000) {
            tags.push({ text: '热销商品', type: 'sales' });
        }
        if (tags.length > 0) {
            tagsEl.innerHTML = tags.map(tag => 
                `<span class="product-tag product-tag-${tag.type}">${tag.text}</span>`
            ).join('');
        } else {
            tagsEl.innerHTML = '<span class="product-tag product-tag-default">精选商品</span>';
        }
    }

    // 设置库存
    const stockEl = document.getElementById('productStock');
    if (stockEl) {
        stockEl.textContent = product.stock > 0 ? `${product.stock}件` : '缺货';
        stockEl.style.color = product.stock > 0 ? '#4caf50' : '#f44336';
    }

    // 设置销量和评价
    const salesEl = document.getElementById('productSales');
    if (salesEl) salesEl.textContent = product.sales;

    const reviewsEl = document.getElementById('productReviews');
    if (reviewsEl) reviewsEl.textContent = product.reviews;

    // 设置主图
    const mainImageEl = document.getElementById('mainProductImage');
    if (mainImageEl && product.images.length > 0) {
        mainImageEl.src = product.images[0];
        mainImageEl.alt = product.name;
    }

    // 设置缩略图
    const thumbnailImagesEl = document.getElementById('thumbnailImages');
    if (thumbnailImagesEl) {
        thumbnailImagesEl.innerHTML = product.images.map((img, index) => 
            `<div class="thumbnail-item ${index === 0 ? 'active' : ''}" onclick="switchImage(${index})">
                <img src="${img}" alt="${product.name}">
            </div>`
        ).join('');
    }

    // 设置规格选项
    const specGroupsEl = document.getElementById('specGroups');
    if (specGroupsEl && product.specs) {
        specGroupsEl.innerHTML = Object.keys(product.specs).map(specKey => {
            const options = product.specs[specKey];
            const specLabel = getSpecLabel(specKey);
            return `
                <div class="spec-group">
                    <span class="spec-label">${specLabel}：</span>
                    <div class="spec-options">
                        ${options.map((option, index) => 
                            `<div class="spec-option ${index === 0 ? 'selected' : ''}" 
                                  onclick="selectSpec('${specKey}', '${option}', event)">${option}</div>`
                        ).join('')}
                    </div>
                </div>
            `;
        }).join('');

        // 初始化选中规格
        Object.keys(product.specs).forEach(specKey => {
            selectedSpecs[specKey] = product.specs[specKey][0];
        });
    }

    // 设置商品描述
    const descriptionEl = document.getElementById('productDescription');
    if (descriptionEl) {
        descriptionEl.innerHTML = `<p>${product.description}</p>`;
    }

    // 设置评价
    loadProductReviews(product);
}

// 获取规格标签
function getSpecLabel(specKey) {
    const labels = {
        color: '颜色',
        size: '尺寸',
        storage: '存储',
        weight: '重量',
        edition: '版本'
    };
    return labels[specKey] || specKey;
}

// 切换图片
function switchImage(index) {
    if (!currentProduct) return;

    currentImageIndex = index;
    const mainImageEl = document.getElementById('mainProductImage');
    if (mainImageEl && currentProduct.images[index]) {
        mainImageEl.src = currentProduct.images[index];
    }

    // 更新缩略图选中状态
    document.querySelectorAll('.thumbnail-item').forEach((item, i) => {
        if (i === index) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// 选择规格
function selectSpec(specKey, option, event) {
    selectedSpecs[specKey] = option;

    // 更新UI
    if (event && event.target) {
        const specGroup = event.target.closest('.spec-group');
        if (specGroup) {
            specGroup.querySelectorAll('.spec-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            event.target.classList.add('selected');
        }
    } else {
        // 如果没有event，通过选项文本查找
        const specGroups = document.querySelectorAll('.spec-group');
        specGroups.forEach(group => {
            const specLabel = group.querySelector('.spec-label');
            if (specLabel && specLabel.textContent.includes(getSpecLabel(specKey))) {
                group.querySelectorAll('.spec-option').forEach(opt => {
                    opt.classList.remove('selected');
                    if (opt.textContent.trim() === option) {
                        opt.classList.add('selected');
                    }
                });
            }
        });
    }
}

// 减少数量
function decreaseQuantity() {
    if (currentQuantity > 1) {
        currentQuantity--;
        updateQuantityDisplay();
        showToast(`数量已调整为 ${currentQuantity}`, 'info', '数量调整');
    } else {
        showToast('数量不能少于1', 'warning', '提示');
    }
}

// 增加数量
function increaseQuantity() {
    if (currentProduct && currentQuantity < currentProduct.stock) {
        currentQuantity++;
        updateQuantityDisplay();
        showToast(`数量已调整为 ${currentQuantity}`, 'info', '数量调整');
    } else {
        showToast('已达到库存上限', 'warning', '提示');
    }
}

// 验证数量
function validateQuantity() {
    const input = document.getElementById('quantityInput');
    if (!input) return;

    let quantity = parseInt(input.value) || 1;
    if (quantity < 1) quantity = 1;
    if (currentProduct && quantity > currentProduct.stock) {
        quantity = currentProduct.stock;
    }

    currentQuantity = quantity;
    updateQuantityDisplay();
}

// 更新数量显示
function updateQuantityDisplay() {
    const input = document.getElementById('quantityInput');
    if (input) {
        input.value = currentQuantity;
    }
}

// 加入购物车
function addToCart() {
    if (!currentProduct) return;

    if (!isLoggedIn()) {
        showToast('请先登录才能加入购物车', 'warning', '需要登录');
        setTimeout(() => {
            if (confirm('是否前往登录页面？')) {
                window.location.href = 'login.html';
            }
        }, 500);
        return;
    }

    const result = addToCart(currentProduct.id, currentQuantity, selectedSpecs);
    if (result.success) {
        showToast(`已将"${currentProduct.name}"加入购物车`, 'success', '添加成功');
        updateCartCount();
    } else {
        showToast(result.message, 'error', '添加失败');
    }
}

// 立即购买
function buyNow() {
    if (!currentProduct) return;

    if (!isLoggedIn()) {
        showToast('请先登录才能立即购买', 'warning', '需要登录');
        setTimeout(() => {
            if (confirm('是否前往登录页面？')) {
                window.location.href = 'login.html';
            }
        }, 500);
        return;
    }

    showToast('正在跳转到结算页面...', 'info', '处理中');
    
    // 将商品添加到购物车并选中
    const cart = getCart();
    const specKey = JSON.stringify(selectedSpecs);
    const existingItem = cart.find(item => 
        item.productId === currentProduct.id && 
        JSON.stringify(item.selectedSpecs) === specKey
    );

    if (existingItem) {
        existingItem.quantity = currentQuantity;
        existingItem.selected = true;
    } else {
        cart.push({
            id: Date.now(),
            productId: currentProduct.id,
            quantity: currentQuantity,
            selectedSpecs: selectedSpecs,
            selected: true,
            addedAt: new Date().toISOString()
        });
    }

    // 取消其他商品的选中状态
    cart.forEach(item => {
        if (item.id !== (existingItem ? existingItem.id : cart[cart.length - 1].id)) {
            item.selected = false;
        }
    });

    saveCart(cart);
    updateCartCount();
    
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

// 加载商品评价
function loadProductReviews(product) {
    const averageRatingEl = document.getElementById('averageRating');
    if (averageRatingEl) {
        averageRatingEl.textContent = product.rating.toFixed(1);
    }

    const ratingStarsEl = document.getElementById('ratingStars');
    if (ratingStarsEl) {
        const fullStars = Math.floor(product.rating);
        const hasHalfStar = product.rating % 1 >= 0.5;
        ratingStarsEl.innerHTML = '★'.repeat(fullStars) + 
            (hasHalfStar ? '☆' : '') + 
            '☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0));
    }

    const totalReviewsEl = document.getElementById('totalReviews');
    if (totalReviewsEl) {
        totalReviewsEl.textContent = product.reviews;
    }

    const reviewsListEl = document.getElementById('reviewsList');
    if (reviewsListEl && product.reviewsList) {
        reviewsListEl.innerHTML = product.reviewsList.map(review => `
            <div class="review-item">
                <div class="review-header">
                    <span class="review-user">${review.user}</span>
                    <span class="review-date">${review.date}</span>
                </div>
                <div class="review-rating-stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
                <div class="review-content">${review.content}</div>
            </div>
        `).join('');
    }
}

// ==================== 购物车页功能 ====================

// 初始化购物车页
function initCartPage() {
    renderCartItems();
    updateCartSummary();
}

// 渲染购物车商品
function renderCartItems() {
    const cartItemsEl = document.getElementById('cartItems');
    const cartEmptyEl = document.getElementById('cartEmpty');
    const cartContainer = document.querySelector('.cart-container > .cart-header');
    
    if (!cartItemsEl) return;

    const cart = getCart();

    if (cart.length === 0) {
        cartItemsEl.innerHTML = '';
        if (cartEmptyEl) cartEmptyEl.style.display = 'block';
        if (cartContainer) cartContainer.style.display = 'none';
        return;
    }

    if (cartEmptyEl) cartEmptyEl.style.display = 'none';
    if (cartContainer) cartContainer.style.display = 'grid';

    cartItemsEl.innerHTML = cart.map(cartItem => {
        const product = getProductById(cartItem.productId);
        if (!product) return '';

        const specText = Object.values(cartItem.selectedSpecs || {}).join(' / ');
        const subtotal = product.price * cartItem.quantity;

        return `
            <div class="cart-item">
                <input type="checkbox" class="cart-item-checkbox" 
                       ${cartItem.selected ? 'checked' : ''} 
                       onchange="toggleCartItem(${cartItem.id})">
                <div class="cart-item-product">
                    <img src="${product.images[0]}" alt="${product.name}" class="cart-item-image"
                         onerror="this.src='https://via.placeholder.com/80x80?text=商品'">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${product.name}</div>
                        ${specText ? `<div class="cart-item-spec">${specText}</div>` : ''}
                    </div>
                </div>
                <div class="cart-item-price">¥${product.price.toFixed(2)}</div>
                <div class="cart-item-quantity">
                    <button onclick="decreaseCartQuantity(${cartItem.id})">-</button>
                    <input type="number" value="${cartItem.quantity}" min="1" 
                           onchange="updateCartQuantity(${cartItem.id}, this.value)">
                    <button onclick="increaseCartQuantity(${cartItem.id})">+</button>
                </div>
                <div class="cart-item-subtotal">¥${subtotal.toFixed(2)}</div>
                <div class="cart-item-delete" onclick="deleteCartItem(${cartItem.id})">删除</div>
            </div>
        `;
    }).join('');

    updateCartSummary();
}

// 切换商品选中状态
function toggleCartItem(cartItemId) {
    toggleCartItemSelection(cartItemId);
    renderCartItems();
}

// 减少购物车商品数量
function decreaseCartQuantity(cartItemId) {
    const cart = getCart();
    const item = cart.find(item => item.id === cartItemId);
    if (item && item.quantity > 1) {
        updateCartItemQuantity(cartItemId, item.quantity - 1);
        showToast(`数量已调整为 ${item.quantity - 1}`, 'info', '数量调整');
        renderCartItems();
    } else {
        showToast('数量不能少于1', 'warning', '提示');
    }
}

// 增加购物车商品数量
function increaseCartQuantity(cartItemId) {
    const cart = getCart();
    const item = cart.find(item => item.id === cartItemId);
    if (item) {
        const product = getProductById(item.productId);
        if (product && item.quantity < product.stock) {
            updateCartItemQuantity(cartItemId, item.quantity + 1);
            showToast(`数量已调整为 ${item.quantity + 1}`, 'info', '数量调整');
            renderCartItems();
        } else {
            showToast('库存不足', 'warning', '提示');
        }
    }
}

// 更新购物车商品数量
function updateCartQuantity(cartItemId, quantity) {
    const qty = parseInt(quantity) || 1;
    updateCartItemQuantity(cartItemId, qty);
    renderCartItems();
}

// 删除购物车商品
function deleteCartItem(cartItemId) {
    if (confirm('确定要删除这个商品吗？')) {
        removeFromCart(cartItemId);
        showToast('商品已从购物车删除', 'success', '删除成功');
        renderCartItems();
    } else {
        showToast('已取消删除操作', 'info', '已取消');
    }
}

// 全选/取消全选
function toggleSelectAll() {
    const selectAllEl = document.getElementById('selectAll') || document.getElementById('selectAllFooter');
    if (!selectAllEl) return;

    const isChecked = selectAllEl.checked;
    toggleSelectAllCartItems(isChecked);
    
    // 同步另一个全选按钮
    const otherSelectAll = document.getElementById('selectAll') || document.getElementById('selectAllFooter');
    if (otherSelectAll && otherSelectAll !== selectAllEl) {
        otherSelectAll.checked = isChecked;
    }

    renderCartItems();
}

// 删除选中商品
function deleteSelected() {
    const selectedItems = getSelectedCartItems();
    if (selectedItems.length === 0) {
        alert('请先选择要删除的商品');
        return;
    }

    if (confirm(`确定要删除选中的 ${selectedItems.length} 件商品吗？`)) {
        deleteSelectedCartItems();
        renderCartItems();
    }
}

// 更新购物车摘要
function updateCartSummary() {
    const selectedItems = getSelectedCartItems();
    const selectedCount = selectedItems.reduce((total, item) => total + item.quantity, 0);
    const totalPrice = getCartTotalPrice(selectedItems);

    const selectedCountEl = document.getElementById('selectedCount');
    if (selectedCountEl) selectedCountEl.textContent = selectedCount;

    const totalPriceEl = document.getElementById('totalPrice');
    if (totalPriceEl) totalPriceEl.textContent = `¥${totalPrice.toFixed(2)}`;

    // 更新全选状态
    const cart = getCart();
    const allSelected = cart.length > 0 && cart.every(item => item.selected);
    document.querySelectorAll('#selectAll, #selectAllFooter').forEach(el => {
        if (el) el.checked = allSelected;
    });
}

// 去结算
function goToCheckout() {
    const selectedItems = getSelectedCartItems();
    if (selectedItems.length === 0) {
        showToast('请先选择要结算的商品', 'warning', '提示');
        return;
    }

    if (!isLoggedIn()) {
        showToast('请先登录才能结算', 'warning', '需要登录');
        setTimeout(() => {
            if (confirm('是否前往登录页面？')) {
                window.location.href = 'login.html';
            }
        }, 500);
        return;
    }

    showToast('正在跳转到结算页面...', 'info', '跳转中');
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 300);
}

// ==================== 结算页功能 ====================

// 初始化结算页
function initCheckoutPage() {
    if (!isLoggedIn()) {
        alert('请先登录');
        window.location.href = 'login.html';
        return;
    }

    const selectedItems = getSelectedCartItems();
    if (selectedItems.length === 0) {
        alert('购物车中没有选中的商品');
        window.location.href = 'cart.html';
        return;
    }

    loadAddresses();
    renderCheckoutProducts(selectedItems);
    calculateCheckoutPrice(selectedItems);
}

// 加载地址
function loadAddresses() {
    const addresses = getAddresses();
    const addressListEl = document.getElementById('addressList');
    
    if (!addressListEl) return;

    if (addresses.length === 0) {
        addressListEl.innerHTML = '<p style="color: #999;">暂无收货地址，请添加</p>';
        return;
    }

    addressListEl.innerHTML = addresses.map((address, index) => `
        <div class="address-item ${index === 0 ? 'selected' : ''}" onclick="selectAddress(${address.id}, event)">
            <div class="address-item-header">
                <span class="address-item-name">${address.name}</span>
                <span class="address-item-phone">${address.phone}</span>
            </div>
            <div class="address-item-detail">${address.region} ${address.detail}</div>
        </div>
    `).join('');

    // 默认选中第一个地址
    if (addresses.length > 0) {
        setSelectedAddressId(addresses[0].id);
    }
}

// 获取地址列表
function getAddresses() {
    const addressesStr = localStorage.getItem('addresses');
    return addressesStr ? JSON.parse(addressesStr) : [];
}

// 保存地址
function saveAddress() {
    const name = document.getElementById('addressName').value.trim();
    const phone = document.getElementById('addressPhone').value.trim();
    const region = document.getElementById('addressRegion').value.trim();
    const detail = document.getElementById('addressDetail').value.trim();

    if (!name || !phone || !region || !detail) {
        showToast('请填写完整的地址信息', 'warning', '提示');
        return;
    }

    const addresses = getAddresses();
    const newAddress = {
        id: Date.now(),
        name,
        phone,
        region,
        detail
    };

    addresses.push(newAddress);
    localStorage.setItem('addresses', JSON.stringify(addresses));

    showToast('地址保存成功', 'success', '保存成功');
    hideAddressForm();
    loadAddresses();
    
    // 清空表单
    document.getElementById('addressName').value = '';
    document.getElementById('addressPhone').value = '';
    document.getElementById('addressRegion').value = '';
    document.getElementById('addressDetail').value = '';
}

// 显示地址表单
function showAddressForm() {
    const form = document.getElementById('addressForm');
    if (form) {
        form.style.display = 'flex';
        showToast('请填写地址信息', 'info', '添加地址');
    }
}

// 隐藏地址表单
function hideAddressForm() {
    const form = document.getElementById('addressForm');
    if (form) {
        form.style.display = 'none';
        showToast('已取消添加地址', 'info', '已取消');
    }
}

// 选择地址
let selectedAddressId = null;
function selectAddress(addressId, event) {
    selectedAddressId = addressId;
    document.querySelectorAll('.address-item').forEach(item => {
        item.classList.remove('selected');
    });
    if (event && event.target) {
        const addressItem = event.target.closest('.address-item');
        if (addressItem) {
            addressItem.classList.add('selected');
        }
    } else {
        // 如果没有event，通过ID查找
        const addressItems = document.querySelectorAll('.address-item');
        addressItems.forEach(item => {
            if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(addressId)) {
                item.classList.add('selected');
            }
        });
    }
}

function setSelectedAddressId(addressId) {
    selectedAddressId = addressId;
}

// 渲染结算商品
function renderCheckoutProducts(selectedItems) {
    const checkoutProductsEl = document.getElementById('checkoutProducts');
    if (!checkoutProductsEl) return;

    checkoutProductsEl.innerHTML = selectedItems.map(cartItem => {
        const product = getProductById(cartItem.productId);
        if (!product) return '';

        const specText = Object.values(cartItem.selectedSpecs || {}).join(' / ');

        return `
            <div class="checkout-product-item">
                <img src="${product.images[0]}" alt="${product.name}" class="checkout-product-image"
                     onerror="this.src='https://via.placeholder.com/80x80?text=商品'">
                <div class="checkout-product-info">
                    <div class="checkout-product-name">${product.name}</div>
                    ${specText ? `<div class="checkout-product-spec">${specText}</div>` : ''}
                    <div class="checkout-product-quantity">数量：${cartItem.quantity}</div>
                </div>
                <div class="checkout-product-price">¥${(product.price * cartItem.quantity).toFixed(2)}</div>
            </div>
        `;
    }).join('');
}

// 计算结算价格
function calculateCheckoutPrice(selectedItems) {
    const productsTotal = getCartTotalPrice(selectedItems);
    const shippingFee = productsTotal >= 99 ? 0 : 10;
    const finalPrice = productsTotal + shippingFee;

    const productsTotalEl = document.getElementById('productsTotal');
    if (productsTotalEl) productsTotalEl.textContent = `¥${productsTotal.toFixed(2)}`;

    const shippingFeeEl = document.getElementById('shippingFee');
    if (shippingFeeEl) {
        shippingFeeEl.textContent = shippingFee === 0 ? '免运费' : `¥${shippingFee.toFixed(2)}`;
    }

    const finalPriceEl = document.getElementById('finalPrice');
    if (finalPriceEl) finalPriceEl.textContent = `¥${finalPrice.toFixed(2)}`;
}

// 提交订单
function submitOrder() {
    if (!selectedAddressId) {
        alert('请选择收货地址');
        return;
    }

    const selectedItems = getSelectedCartItems();
    if (selectedItems.length === 0) {
        alert('没有选中的商品');
        return;
    }

    // 生成订单号
    const orderNumber = 'ORD' + Date.now();

    // 保存订单
    const order = {
        id: Date.now(),
        orderNumber,
        items: selectedItems,
        addressId: selectedAddressId,
        totalPrice: getCartTotalPrice(selectedItems) + (getCartTotalPrice(selectedItems) >= 99 ? 0 : 10),
        status: 'pending',
        createdAt: new Date().toISOString()
    };

    const orders = getOrders();
    orders.push(order);
    localStorage.setItem('orders', JSON.stringify(orders));

    // 从购物车中移除已购买的商品
    const cart = getCart();
    const newCart = cart.filter(item => !item.selected);
    saveCart(newCart);
    updateCartCount();

    // 显示成功提示
    showOrderSuccess(orderNumber);
}

// 获取订单列表
function getOrders() {
    const ordersStr = localStorage.getItem('orders');
    return ordersStr ? JSON.parse(ordersStr) : [];
}

// 显示订单成功
function showOrderSuccess(orderNumber) {
    const modal = document.getElementById('orderSuccessModal');
    const orderNumberEl = document.getElementById('orderNumber');
    
    if (orderNumberEl) orderNumberEl.textContent = orderNumber;
    if (modal) modal.style.display = 'flex';
}

// 关闭订单成功提示
function closeOrderSuccess() {
    showToast('正在返回首页...', 'info', '跳转中');
    const modal = document.getElementById('orderSuccessModal');
    if (modal) modal.style.display = 'none';
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
}

// 返回首页
function goToHome() {
    showToast('正在返回首页...', 'info', '跳转中');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
}

// ==================== 登录注册页功能 ====================

// 切换标签页
function switchTab(tab) {
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        showToast('已切换到登录页面', 'info', '切换');
    } else {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.style.display = 'block';
        loginForm.style.display = 'none';
        showToast('已切换到注册页面', 'info', '切换');
    }
}

// 切换密码显示/隐藏
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const wrapper = input.parentElement;
    if (!wrapper) return;

    const toggleBtn = wrapper.querySelector('.password-toggle');
    const eyeIcon = toggleBtn ? toggleBtn.querySelector('.eye-icon') : null;

    if (input.type === 'password') {
        input.type = 'text';
        if (eyeIcon) {
            eyeIcon.classList.add('eye-open');
            eyeIcon.classList.remove('eye-closed');
        }
        if (toggleBtn) toggleBtn.classList.add('is-open');
    } else {
        input.type = 'password';
        if (eyeIcon) {
            eyeIcon.classList.remove('eye-open');
            eyeIcon.classList.add('eye-closed');
        }
        if (toggleBtn) toggleBtn.classList.remove('is-open');
    }
}

// 密码强度检测
function checkPasswordStrength(password) {
    const strengthEl = document.getElementById('passwordStrength');
    if (!strengthEl) return;
    
    if (password.length === 0) {
        strengthEl.classList.remove('show', 'weak', 'medium', 'strong');
        return;
    }
    
    strengthEl.classList.add('show');
    
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;
    
    strengthEl.innerHTML = '<div class="password-strength-bar"></div>';
    
    if (strength <= 2) {
        strengthEl.className = 'password-strength show weak';
    } else if (strength <= 3) {
        strengthEl.className = 'password-strength show medium';
    } else {
        strengthEl.className = 'password-strength show strong';
    }
}

// 监听密码输入
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', function() {
        const registerPassword = document.getElementById('registerPassword');
        if (registerPassword) {
            registerPassword.addEventListener('input', function() {
                checkPasswordStrength(this.value);
            });
        }
    });
}

// 处理登录（异步，连接后端数据库）
async function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const messageEl = document.getElementById('loginMessage');

    if (!username || !password) {
        showMessage(messageEl, '请填写用户名和密码', 'error');
        showToast('请填写用户名和密码', 'error', '登录失败');
        return;
    }

    // 禁用提交按钮，防止重复提交
    const submitBtn = document.getElementById('loginSubmitBtn') || document.querySelector('.btn-auth');
    const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-icon">⏳</span><span>登录中...</span>';
    }

    showToast('正在登录...', 'info', '登录中');
    
    try {
        const result = await loginUser(username, password);
        
        if (result.success) {
            showMessage(messageEl, result.message, 'success');
            showToast('登录成功！', 'success', '登录成功');
            updateUserInfo();
            setTimeout(() => {
                const returnUrl = new URLSearchParams(window.location.search).get('return') || 'index.html';
                window.location.href = returnUrl;
            }, 1000);
        } else {
            showMessage(messageEl, result.message, 'error');
            showToast(result.message, 'error', '登录失败');
            // 恢复提交按钮
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML || '<span class="btn-icon">✓</span><span>登录</span>';
            }
            // 出错时清空密码，保留用户名
            const pwdInput = document.getElementById('loginPassword');
            if (pwdInput) pwdInput.value = '';
        }
    } catch (error) {
        console.error('登录处理错误:', error);
        showMessage(messageEl, '登录失败，请稍后重试', 'error');
        showToast('登录失败，请稍后重试', 'error', '登录失败');
        // 恢复提交按钮
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML || '<span class="btn-icon">✓</span><span>登录</span>';
        }
        const pwdInput = document.getElementById('loginPassword');
        if (pwdInput) pwdInput.value = '';
    }
}

// 处理注册（异步，连接后端数据库）
async function handleRegister() {
    const username = document.getElementById('registerUsername').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const messageEl = document.getElementById('registerMessage');
    const agreeTerms = document.getElementById('agreeTerms');

    // 验证必填字段
    if (!username || !email || !password || !confirmPassword) {
        showMessage(messageEl, '请填写所有字段', 'error');
        showToast('请填写所有字段', 'error', '注册失败');
        return;
    }

    // 验证同意条款
    if (!agreeTerms || !agreeTerms.checked) {
        showMessage(messageEl, '请先同意用户协议和隐私政策', 'error');
        showToast('请先同意用户协议和隐私政策', 'error', '注册失败');
        return;
    }

    // 验证密码一致性
    if (password !== confirmPassword) {
        showMessage(messageEl, '两次输入的密码不一致', 'error');
        showToast('两次输入的密码不一致', 'error', '注册失败');
        return;
    }

    // 禁用提交按钮，防止重复提交
    const submitBtn = document.getElementById('registerSubmitBtn') || document.querySelector('.btn-auth');
    const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-icon">⏳</span><span>注册中...</span>';
    }

    showToast('正在注册...', 'info', '注册中');
    
    try {
        const result = await registerUser(username, email, password);
        
        if (result.success) {
            showMessage(messageEl, result.message, 'success');
            showToast('注册成功！', 'success', '注册成功');
            setTimeout(() => {
                // 跳转到登录页面，并填充用户名
                window.location.href = `login.html?username=${encodeURIComponent(username)}`;
            }, 1500);
        } else {
            showMessage(messageEl, result.message, 'error');
            showToast(result.message, 'error', '注册失败');
            // 恢复提交按钮
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML || '<span class="btn-icon">✓</span><span>立即注册</span>';
            }
        }
    } catch (error) {
        console.error('注册处理错误:', error);
        showMessage(messageEl, '注册失败，请稍后重试', 'error');
        showToast('注册失败，请稍后重试', 'error', '注册失败');
        // 恢复提交按钮
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML || '<span class="btn-icon">✓</span><span>立即注册</span>';
        }
    }
}

// 显示消息
function showMessage(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = `auth-message ${type}`;
    el.style.display = 'block';
}

// ==================== 页面初始化 ====================

// 根据当前页面初始化相应功能
window.addEventListener('DOMContentLoaded', function() {
    // 初始化弹窗容器
    initToastContainer();
    
    const path = window.location.pathname;
    
    if (path.includes('index.html') || path === '/' || path.endsWith('/')) {
        initHomePage();
    } else if (path.includes('category.html')) {
        // initCategoryPage 在 category.html 中单独调用
    } else if (path.includes('search.html')) {
        // initSearchPage 在 search.html 中单独调用
    } else if (path.includes('product-detail.html')) {
        // initProductDetail 在 product-detail.html 中单独调用
    } else if (path.includes('cart.html')) {
        initCartPage();
    } else if (path.includes('checkout.html')) {
        initCheckoutPage();
    }
    
    // 更新用户信息和购物车数量
    updateUserInfo();
    updateCartCount();
    
    // 为所有按钮添加点击提示（如果没有onclick属性）
    addButtonClickListeners();
});


