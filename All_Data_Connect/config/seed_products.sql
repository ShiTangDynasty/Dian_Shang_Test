-- =====================================================
-- 商品管理数据填充脚本
-- 用于填充商品分类和示例商品数据
-- =====================================================

USE shopping_website_one;

-- =====================================================
-- 1. 商品分类数据
-- =====================================================
INSERT INTO categories (name, icon, sort_order, status) VALUES
('电子产品', '📱', 1, 'active'),
('服装', '👕', 2, 'active'),
('食品', '🍎', 3, 'active'),
('图书', '📚', 4, 'active'),
('家居', '🏠', 5, 'active'),
('美妆', '💄', 6, 'active'),
('运动', '⚽', 7, 'active'),
('数码', '💻', 8, 'active');

-- =====================================================
-- 2. 检查现有商户账户数量
-- =====================================================

-- 查看现有商户账户数量（供填充商品时参考）
SELECT COUNT(*) AS merchant_count FROM merchant_accounts;

-- =====================================================
-- 3. 如果商户账户不存在，创建示例商户
-- 注意：merchant_id 字段需要等于 id 字段
-- =====================================================

-- 检查是否需要创建商户账户
-- 由于 INSERT IGNORE 不会触发自增，我们使用更可靠的方式

-- 方式一：如果表为空，直接插入
INSERT IGNORE INTO merchant_accounts (merchant_id, username, email, password, status, created_at, updated_at)
VALUES
(1, 'merchant1', 'merchant1@example.com', '$2b$10$dummy_password_placeholder1', 'active', NOW(), NOW()),
(2, 'merchant2', 'merchant2@example.com', '$2b$10$dummy_password_placeholder2', 'active', NOW(), NOW()),
(3, 'merchant3', 'merchant3@example.com', '$2b$10$dummy_password_placeholder3', 'active', NOW(), NOW());

-- 如果 merchant_id 为空或不相等，更新它
UPDATE merchant_accounts SET merchant_id = id WHERE merchant_id IS NULL OR merchant_id != id;

-- =====================================================
-- 4. 为商户创建关联店铺
-- =====================================================

-- 为商户1创建店铺
INSERT IGNORE INTO merchant_shops (account_id, shop_name, description, contact_name, contact_phone, contact_email, province, city, rating, followers_count, created_at, updated_at)
VALUES
(1, '数码潮流店', '专注数码产品，正品保障，假一赔十', '张经理', '13800138001', 'contact@shop1.com', '北京', '朝阳区', 4.85, 5000, NOW(), NOW());

-- 为商户2创建店铺
INSERT IGNORE INTO merchant_shops (account_id, shop_name, description, contact_name, contact_phone, contact_email, province, city, rating, followers_count, created_at, updated_at)
VALUES
(2, '时尚衣橱', '精选时尚服饰，品质保证', '李店长', '13800138002', 'contact@shop2.com', '上海', '浦东新区', 4.78, 3200, NOW(), NOW());

-- 为商户3创建店铺
INSERT IGNORE INTO merchant_shops (account_id, shop_name, description, contact_name, contact_phone, contact_email, province, city, rating, followers_count, created_at, updated_at)
VALUES
(3, '美食天地', '进口食品，健康美味', '王老板', '13800138003', 'contact@shop3.com', '广州', '天河区', 4.92, 6800, NOW(), NOW());

-- =====================================================
-- 5. 电子产品分类商品（商户1）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(1, 'iPhone 15 Pro Max', '全新旗舰智能手机', 'Apple iPhone 15 Pro Max 采用钛金属设计，A17 Pro芯片，4800万像素主摄，支持专业摄影功能。全新Type-C接口，续航更持久。', 1, 8999.00, 9999.00, 50, 120, 4.95, 35,
 '["https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400", "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400"]',
 'active'),

(1, 'MacBook Pro 14英寸', '性能怪兽，专业创作利器', '搭载M3 Pro芯片，Liquid Retina XDR显示屏，18小时续航。支持多任务处理，专业级性能释放。', 1, 14999.00, 16999.00, 30, 85, 4.92, 28,
 '["https://images.unsplash.com/photo-1517336714731-489689fd1ca4?w=400", "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=400"]',
 'active'),

(1, 'AirPods Pro 第二代', '主动降噪，沉浸音乐', '全新H2芯片，个性化空间音频，自适应通透模式。电池续航更持久，触控操作更便捷。', 1, 1799.00, 1999.00, 200, 560, 4.88, 156,
 '["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400", "https://images.unsplash.com/photo-1570421093343-7512a08477d8?w=400"]',
 'active'),

(1, 'iPad Air 第五代', '轻强大，够精彩', 'M1芯片加持，性能翻倍。10.9英寸Liquid Retina显示屏，支持Apple Pencil和妙控键盘。', 1, 4799.00, 5299.00, 80, 230, 4.85, 67,
 '["https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400", "https://images.unsplash.com/photo-1512850183842-76147a4c7817?w=400"]',
 'active'),

(1, 'Apple Watch Series 9', '智能手表，健康伴侣', 'S9芯片，显示更亮。体温感应，经期追踪，睡眠监测。全方位守护您的健康。', 1, 2999.00, 3299.00, 150, 420, 4.90, 112,
 '["https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=400", "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=400"]',
 'active');

-- =====================================================
-- 6. 服装分类商品（商户2）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(2, '男士休闲夹克', '时尚保暖，简约大方', '优质面料，舒适透气。经典版型，适合各种场合穿着。秋冬必备单品。', 2, 399.00, 599.00, 300, 890, 4.75, 245,
 '["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400", "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400"]',
 'active'),

(2, '女士连衣裙', '优雅气质，时尚之选', '精选面料，垂坠感好。修身剪裁，凸显身材曲线。约会、聚会必备。', 2, 299.00, 459.00, 500, 1250, 4.82, 380,
 '["https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400", "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=400"]',
 'active'),

(2, '男士牛仔裤', '经典百搭，舒适耐穿', '优质牛仔面料，柔软亲肤。不挑身材，万年经典款型。', 2, 199.00, 299.00, 800, 2100, 4.78, 520,
 '["https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=400", "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400"]',
 'active'),

(2, '女士针织衫', '柔软保暖，时尚百搭', '100%纯羊毛，柔软不扎。基础款式，衣橱必备单品。', 2, 249.00, 399.00, 450, 980, 4.80, 298,
 '["https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400", "https://images.unsplash.com/photo-1455587734955-081b22074882?w=400"]',
 'active');

-- =====================================================
-- 7. 食品分类商品（商户3）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(3, '进口车厘子 1kg', '智利进口，新鲜直达', '精选智利进口车厘子，果实饱满，色泽艳丽。脆甜多汁，品质保证。', 3, 168.00, 198.00, 200, 560, 4.92, 180,
 '["https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400", "https://images.unsplash.com/photo-1610832958506-aa0e6bcb0f61?w=400"]',
 'active'),

(3, '有机牛奶 1L*12盒', '进口有机，天然营养', '进口有机认证牧场奶源，天然无添加。富含钙和蛋白质。', 3, 89.00, 108.00, 500, 1890, 4.88, 456,
 '["https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400", "https://images.unsplash.com/photo-1564890369478-c5c31472a7f1?w=400"]',
 'active'),

(3, '进口坚果礼盒', '多种坚果，营养美味', '美国进口坚果组合：核桃、杏仁、腰果、夏威夷果。科学配比，营养均衡。', 3, 128.00, 168.00, 300, 890, 4.85, 267,
 '["https://images.unsplash.com/photo-1596910547037-846b7dd4c27b?w=400", "https://images.unsplash.com/photo-1603569283847-aa295f0d016a?w=400"]',
 'active'),

(3, '即食燕窝 6瓶装', '滋补养颜，品质之选', '印尼进口燕窝，传统炖煮工艺。开盖即食，方便营养。', 3, 598.00, 798.00, 100, 320, 4.90, 98,
 '["https://images.unsplash.com/photo-1585435557343-3b092031a831?w=400", "https://images.unsplash.com/photo-1546549032-9571cd6b27a?w=400"]',
 'active');

-- =====================================================
-- 8. 图书分类商品（商户1）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(1, '《活着》- 余华', '精装版，经典文学', '讲述农民福贵跌宕起伏的一生，展现生命的韧性与希望。余华代表作，销量破千万册。', 4, 39.00, 49.00, 1000, 5680, 4.95, 1890,
 '["https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400", "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400"]',
 'active'),

(1, '《百年孤独》- 加西亚·马尔克斯', '诺贝尔文学奖作品', '布恩迪亚家族七代人的传奇故事，拉美魔幻现实主义文学代表作。', 4, 49.00, 68.00, 800, 3200, 4.93, 956,
 '["https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=400", "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=400"]',
 'active'),

(1, '《原则》- 瑞·达利欧', '华尔街投资大神的人生智慧', '桥水基金创始人分享生活和工作原则，助你做出更好的决策。', 4, 68.00, 88.00, 600, 2100, 4.88, 678,
 '["https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400", "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400"]',
 'active');

-- =====================================================
-- 9. 家居分类商品（商户2）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(2, '北欧风布艺沙发', '舒适简约，品质生活', '进口面料，高回弹海绵。经典北欧风格，为客厅增添温馨氛围。', 5, 3999.00, 5999.00, 50, 180, 4.82, 56,
 '["https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400", "https://images.unsplash.com/photo-1550226891-ef816aed4a98?w=400"]',
 'active'),

(2, '记忆棉床垫 180x200cm', '舒适支撑，健康睡眠', '高密度记忆棉，支撑性好。透气防螨，提升睡眠质量。', 5, 1299.00, 1899.00, 80, 290, 4.78, 89,
 '["https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400", "https://images.unsplash.com/photo-1505693416388-f69ad21f3246?w=400"]',
 'active'),

(2, '北欧风灯具套装', '简约现代，温馨照明', '包含客厅灯+卧室灯+餐厅灯。LED光源，节能环保。', 5, 899.00, 1299.00, 120, 420, 4.85, 134,
 '["https://images.unsplash.com/photo-1513506003013-88637525c000?w=400", "https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=400"]',
 'active');

-- =====================================================
-- 10. 不同状态的商品（下架、售罄）
-- =====================================================
INSERT INTO products (merchant_id, name, subtitle, description, category_id, price, original_price, stock, sales, rating, reviews_count, images, status)
VALUES
(1, '限量版收藏玩偶', '绝版限量，先到先得', '品牌联名限量款，具有收藏价值。数量有限，售完即止。', 1, 599.00, 799.00, 0, 89, 4.95, 45,
 '["https://images.unsplash.com/photo-1606092195730-5d7b9af1ef4d?w=400"]',
 'sold_out'),

(1, '测试下架商品', '内部测试用', '此商品为测试数据，已下架处理。', 1, 99.00, 199.00, 10, 0, 0.00, 0,
 '["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400"]',
 'inactive');

-- =====================================================
-- 11. 验证数据
-- =====================================================

-- 查看商品分类
SELECT * FROM categories ORDER BY sort_order;

-- 查看商户账户
SELECT id, merchant_id, username, email, status FROM merchant_accounts;

-- 查看店铺信息
SELECT s.id, s.account_id, s.shop_name, a.username as merchant_username
FROM merchant_shops s
JOIN merchant_accounts a ON s.account_id = a.id;

-- 查看商品数量
SELECT COUNT(*) AS product_count FROM products;

-- 查看各商户商品数量
SELECT merchant_id, COUNT(*) AS product_count, SUM(stock) AS total_stock, SUM(sales) AS total_sales
FROM products
GROUP BY merchant_id;

-- 查看商品列表（带分类）
SELECT p.id, p.name, p.price, p.stock, p.status, c.name AS category_name, p.sales
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
ORDER BY p.id;

-- 查看各状态商品数量
SELECT status, COUNT(*) AS count FROM products GROUP BY status;
