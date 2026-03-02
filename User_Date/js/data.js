// 模拟商品数据
const productsData = [
    {
        id: 1,
        name: 'iPhone 15 Pro Max',
        subtitle: '全新A17 Pro芯片，钛金属设计',
        price: 9999,
        originalPrice: 10999,
        category: 'electronics',
        images: ['https://via.placeholder.com/400x400?text=iPhone+15', 'https://via.placeholder.com/400x400?text=iPhone+15+2'],
        stock: 50,
        sales: 1250,
        reviews: 89,
        rating: 4.8,
        description: 'iPhone 15 Pro Max采用钛金属设计，配备A17 Pro芯片，性能强劲。6.7英寸超视网膜XDR显示屏，支持ProMotion技术。4800万像素主摄像头，支持5倍光学变焦。',
        specs: {
            color: ['深空黑色', '原色钛金属', '白色钛金属', '蓝色钛金属'],
            storage: ['256GB', '512GB', '1TB']
        },
        reviewsList: [
            { user: '张三', date: '2024-01-15', rating: 5, content: '非常满意，性能强大，拍照效果很棒！' },
            { user: '李四', date: '2024-01-10', rating: 4, content: '整体不错，就是价格有点贵。' },
            { user: '王五', date: '2024-01-08', rating: 5, content: '钛金属质感很好，系统流畅。' }
        ]
    },
    {
        id: 2,
        name: 'MacBook Pro 16英寸',
        subtitle: 'M3 Max芯片，专业级性能',
        price: 19999,
        originalPrice: 21999,
        category: 'electronics',
        images: ['https://via.placeholder.com/400x400?text=MacBook+Pro', 'https://via.placeholder.com/400x400?text=MacBook+Pro+2'],
        stock: 30,
        sales: 680,
        reviews: 45,
        rating: 4.9,
        description: 'MacBook Pro 16英寸配备M3 Max芯片，18核CPU和40核GPU，性能卓越。16.2英寸Liquid Retina XDR显示屏，支持P3广色域。',
        specs: {
            color: ['深空灰色', '银色'],
            storage: ['512GB', '1TB', '2TB']
        },
        reviewsList: [
            { user: '赵六', date: '2024-01-12', rating: 5, content: '性能非常强大，适合专业工作。' },
            { user: '孙七', date: '2024-01-05', rating: 5, content: '屏幕显示效果极佳，续航也很给力。' }
        ]
    },
    {
        id: 3,
        name: '时尚休闲T恤',
        subtitle: '纯棉材质，舒适透气',
        price: 89,
        originalPrice: 129,
        category: 'clothing',
        images: ['https://via.placeholder.com/400x400?text=T-Shirt', 'https://via.placeholder.com/400x400?text=T-Shirt+2'],
        stock: 200,
        sales: 3200,
        reviews: 156,
        rating: 4.6,
        description: '采用100%纯棉材质，柔软舒适，透气性好。经典版型设计，适合日常休闲穿着。',
        specs: {
            color: ['白色', '黑色', '灰色', '蓝色'],
            size: ['S', 'M', 'L', 'XL', 'XXL']
        },
        reviewsList: [
            { user: '周八', date: '2024-01-14', rating: 5, content: '质量很好，穿着舒适。' },
            { user: '吴九', date: '2024-01-11', rating: 4, content: '颜色很正，就是稍微有点薄。' }
        ]
    },
    {
        id: 4,
        name: '有机苹果 5kg装',
        subtitle: '新鲜有机，健康美味',
        price: 58,
        originalPrice: 68,
        category: 'food',
        images: ['https://via.placeholder.com/400x400?text=Apple', 'https://via.placeholder.com/400x400?text=Apple+2'],
        stock: 500,
        sales: 8500,
        reviews: 420,
        rating: 4.7,
        description: '精选有机苹果，无农药残留，新鲜采摘。口感脆甜，营养丰富，适合全家食用。',
        specs: {
            weight: ['3kg', '5kg', '10kg']
        },
        reviewsList: [
            { user: '郑十', date: '2024-01-13', rating: 5, content: '非常新鲜，味道很好！' },
            { user: '钱一', date: '2024-01-09', rating: 4, content: '包装很好，苹果很新鲜。' }
        ]
    },
    {
        id: 5,
        name: 'JavaScript高级程序设计',
        subtitle: '第4版，前端开发必读',
        price: 128,
        originalPrice: 149,
        category: 'books',
        images: ['https://via.placeholder.com/400x400?text=Book', 'https://via.placeholder.com/400x400?text=Book+2'],
        stock: 150,
        sales: 5600,
        reviews: 890,
        rating: 4.9,
        description: 'JavaScript经典教程，全面介绍JavaScript语言特性，适合有一定基础的开发者深入学习。',
        specs: {
            edition: ['精装版', '平装版']
        },
        reviewsList: [
            { user: '孙二', date: '2024-01-16', rating: 5, content: '非常经典的书，内容详实。' },
            { user: '李三', date: '2024-01-07', rating: 5, content: '前端开发必读书籍，强烈推荐！' }
        ]
    },
    {
        id: 6,
        name: '北欧风格台灯',
        subtitle: '简约设计，护眼LED',
        price: 299,
        originalPrice: 399,
        category: 'home',
        images: ['https://via.placeholder.com/400x400?text=Lamp', 'https://via.placeholder.com/400x400?text=Lamp+2'],
        stock: 80,
        sales: 1200,
        reviews: 78,
        rating: 4.5,
        description: '北欧简约风格设计，采用护眼LED光源，支持三档调光。金属材质，质感优良。',
        specs: {
            color: ['白色', '黑色', '原木色']
        },
        reviewsList: [
            { user: '王四', date: '2024-01-15', rating: 4, content: '设计很好看，灯光柔和。' },
            { user: '张五', date: '2024-01-10', rating: 5, content: '质量不错，性价比高。' }
        ]
    },
    {
        id: 7,
        name: 'AirPods Pro 2',
        subtitle: '主动降噪，空间音频',
        price: 1899,
        originalPrice: 1999,
        category: 'electronics',
        images: ['https://via.placeholder.com/400x400?text=AirPods', 'https://via.placeholder.com/400x400?text=AirPods+2'],
        stock: 100,
        sales: 3200,
        reviews: 256,
        rating: 4.8,
        description: 'AirPods Pro 2配备H2芯片，支持主动降噪和自适应通透模式。空间音频技术，带来沉浸式听觉体验。',
        specs: {
            color: ['白色']
        },
        reviewsList: [
            { user: '赵六', date: '2024-01-14', rating: 5, content: '降噪效果很好，音质出色。' },
            { user: '孙七', date: '2024-01-11', rating: 5, content: '非常满意，值得购买。' }
        ]
    },
    {
        id: 8,
        name: '运动休闲鞋',
        subtitle: '透气网面，缓震舒适',
        price: 399,
        originalPrice: 499,
        category: 'clothing',
        images: ['https://via.placeholder.com/400x400?text=Shoes', 'https://via.placeholder.com/400x400?text=Shoes+2'],
        stock: 300,
        sales: 5600,
        reviews: 320,
        rating: 4.7,
        description: '采用透气网面材质，轻便舒适。EVA缓震中底，有效减少运动冲击。适合日常运动和休闲穿着。',
        specs: {
            color: ['黑色', '白色', '灰色', '蓝色'],
            size: ['38', '39', '40', '41', '42', '43', '44']
        },
        reviewsList: [
            { user: '周八', date: '2024-01-13', rating: 5, content: '穿着很舒服，透气性好。' },
            { user: '吴九', date: '2024-01-08', rating: 4, content: '质量不错，性价比高。' }
        ]
    }
];

// 搜索关键词联想数据
const searchSuggestions = [
    'iPhone', 'MacBook', 'iPad', 'AirPods',
    'T恤', '运动鞋', '牛仔裤', '外套',
    '苹果', '有机食品', '零食', '饮料',
    'JavaScript', 'Python', '前端开发', '编程',
    '台灯', '沙发', '床', '桌子'
];

// 分类数据结构（包含子分类）
const categoryData = {
    electronics: {
        id: 'electronics',
        name: '电子产品',
        icon: '📱',
        subcategories: [
            { id: 'phone', name: '手机' },
            { id: 'computer', name: '电脑' },
            { id: 'audio', name: '音频设备' },
            { id: 'accessories', name: '配件' }
        ]
    },
    clothing: {
        id: 'clothing',
        name: '服装',
        icon: '👕',
        subcategories: [
            { id: 'shirt', name: '上衣' },
            { id: 'pants', name: '裤子' },
            { id: 'shoes', name: '鞋子' },
            { id: 'accessories', name: '配饰' }
        ]
    },
    food: {
        id: 'food',
        name: '食品',
        icon: '🍔',
        subcategories: [
            { id: 'fruit', name: '水果' },
            { id: 'snack', name: '零食' },
            { id: 'drink', name: '饮料' },
            { id: 'fresh', name: '生鲜' }
        ]
    },
    books: {
        id: 'books',
        name: '图书',
        icon: '📚',
        subcategories: [
            { id: 'tech', name: '技术类' },
            { id: 'literature', name: '文学类' },
            { id: 'business', name: '商业类' },
            { id: 'education', name: '教育类' }
        ]
    },
    home: {
        id: 'home',
        name: '家居',
        icon: '🏠',
        subcategories: [
            { id: 'furniture', name: '家具' },
            { id: 'decoration', name: '装饰' },
            { id: 'lighting', name: '照明' },
            { id: 'kitchen', name: '厨房用品' }
        ]
    }
};

// 获取所有分类
function getAllCategories() {
    return Object.values(categoryData);
}

// 根据ID获取分类
function getCategoryById(id) {
    return categoryData[id];
}

// 根据分类和子分类获取商品
function getProductsByCategoryAndSubcategory(categoryId, subcategoryId = '') {
    let products = getProductsByCategory(categoryId);
    
    // 如果有子分类，进一步筛选（这里简化处理，实际应该根据商品属性筛选）
    // 暂时返回所有分类商品
    return products;
}

// 获取所有商品
function getAllProducts() {
    return productsData;
}

// 根据ID获取商品
function getProductById(id) {
    return productsData.find(product => product.id === parseInt(id));
}

// 根据分类获取商品
function getProductsByCategory(category) {
    if (!category) return productsData;
    return productsData.filter(product => product.category === category);
}

// 搜索商品
function searchProducts(keyword) {
    if (!keyword) return productsData;
    const lowerKeyword = keyword.toLowerCase();
    return productsData.filter(product => 
        product.name.toLowerCase().includes(lowerKeyword) ||
        product.subtitle.toLowerCase().includes(lowerKeyword) ||
        product.description.toLowerCase().includes(lowerKeyword)
    );
}

// 获取搜索建议
function getSearchSuggestions(keyword) {
    if (!keyword) return [];
    const lowerKeyword = keyword.toLowerCase();
    return searchSuggestions.filter(suggestion => 
        suggestion.toLowerCase().includes(lowerKeyword)
    ).slice(0, 5);
}

// 排序商品
function sortProducts(products, sortType) {
    const sorted = [...products];
    switch(sortType) {
        case 'price':
        case 'price-asc':
            return sorted.sort((a, b) => a.price - b.price);
        case 'price-desc':
            return sorted.sort((a, b) => b.price - a.price);
        case 'sales':
            return sorted.sort((a, b) => b.sales - a.sales);
        case 'rating':
            return sorted.sort((a, b) => b.rating - a.rating);
        case 'newest':
            return sorted.sort((a, b) => b.id - a.id);
        default:
            return sorted;
    }
}

// 智能推荐算法：基于多维度评分
function getRecommendedProducts(products, limit = 8) {
    // 计算每个商品的推荐分数
    const scoredProducts = products.map(product => {
        // 销量分数（0-40分）
        const maxSales = Math.max(...products.map(p => p.sales));
        const salesScore = (product.sales / maxSales) * 40;
        
        // 评分分数（0-30分）
        const ratingScore = (product.rating / 5) * 30;
        
        // 库存分数（0-10分，库存越多分数越高，但不超过上限）
        const stockScore = Math.min((product.stock / 100) * 10, 10);
        
        // 价格优势分数（0-20分，有折扣的商品分数更高）
        let priceScore = 0;
        if (product.originalPrice && product.originalPrice > product.price) {
            const discount = (product.originalPrice - product.price) / product.originalPrice;
            priceScore = discount * 20;
        }
        
        const totalScore = salesScore + ratingScore + stockScore + priceScore;
        
        return {
            ...product,
            recommendScore: totalScore
        };
    });
    
    // 按推荐分数排序
    return scoredProducts
        .sort((a, b) => b.recommendScore - a.recommendScore)
        .slice(0, limit);
}

// 根据价格区间筛选商品
function filterProductsByPrice(products, priceRange) {
    if (!priceRange) return products;
    
    const [min, max] = priceRange.split('-').map(p => p === '' ? Infinity : parseInt(p));
    
    return products.filter(product => {
        if (max === Infinity) {
            return product.price >= min;
        }
        return product.price >= min && product.price <= max;
    });
}

// 获取热门搜索词
function getHotSearchKeywords() {
    // 基于商品销量和搜索频率生成热门搜索词
    const hotKeywords = [
        'iPhone', 'MacBook', 'AirPods',
        'T恤', '运动鞋', '牛仔裤',
        '有机苹果', '零食',
        'JavaScript', '编程',
        '台灯', '沙发'
    ];
    return hotKeywords.slice(0, 8);
}

