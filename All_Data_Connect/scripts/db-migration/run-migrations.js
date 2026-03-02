const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigrations() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one',
        charset: 'utf8mb4',
        multipleStatements: true
    });

    try {
        console.log('开始执行数据库迁移...\n');

        // 1. 创建 product_skus 表
        console.log('1. 创建 product_skus 表...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS product_skus (
                id INT AUTO_INCREMENT PRIMARY KEY,
                product_id INT NOT NULL COMMENT '商品ID',
                sku_name VARCHAR(200) DEFAULT NULL COMMENT 'SKU名称（如：红色 L码）',
                sku_specs JSON DEFAULT NULL COMMENT '规格属性（JSON：{"颜色":"红色","尺寸":"L"}）',
                price DECIMAL(10, 2) NOT NULL COMMENT 'SKU售价',
                original_price DECIMAL(10, 2) DEFAULT NULL COMMENT 'SKU原价',
                stock INT DEFAULT 0 COMMENT 'SKU库存',
                barcode VARCHAR(100) DEFAULT NULL COMMENT 'SKU条码',
                sku_image VARCHAR(500) DEFAULT NULL COMMENT 'SKU主图URL',
                status VARCHAR(20) NOT NULL DEFAULT '在售' COMMENT 'SKU状态：在售/下架',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
                INDEX idx_product_id (product_id),
                INDEX idx_status (status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品SKU表'
        `);
        console.log('   ✓ product_skus 表创建成功\n');

        // 2. 增强 products 表字段
        console.log('2. 增强 products 表字段...');

        // 检查并添加 brand 字段
        const [brandExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'brand'");
        if (brandExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN brand VARCHAR(100) DEFAULT NULL COMMENT '品牌' AFTER description");
            console.log('   ✓ 添加 brand 字段');
        } else {
            console.log('   - brand 字段已存在');
        }

        // 检查并添加 origin 字段
        const [originExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'origin'");
        if (originExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN origin VARCHAR(100) DEFAULT NULL COMMENT '产地/发货地' AFTER brand");
            console.log('   ✓ 添加 origin 字段');
        } else {
            console.log('   - origin 字段已存在');
        }

        // 检查并添加 barcode 字段
        const [barcodeExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'barcode'");
        if (barcodeExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN barcode VARCHAR(100) DEFAULT NULL COMMENT '商品条码' AFTER origin");
            console.log('   ✓ 添加 barcode 字段');
        } else {
            console.log('   - barcode 字段已存在');
        }

        // 检查并添加 weight 字段
        const [weightExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'weight'");
        if (weightExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN weight DECIMAL(10, 3) DEFAULT NULL COMMENT '重量(kg)' AFTER barcode");
            console.log('   ✓ 添加 weight 字段');
        } else {
            console.log('   - weight 字段已存在');
        }

        // 检查并添加 volume 字段
        const [volumeExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'volume'");
        if (volumeExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN volume DECIMAL(10, 4) DEFAULT NULL COMMENT '体积(m³)' AFTER weight");
            console.log('   ✓ 添加 volume 字段');
        } else {
            console.log('   - volume 字段已存在');
        }

        // 检查并添加 detail_images 字段
        const [detailImagesExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'detail_images'");
        if (detailImagesExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN detail_images JSON DEFAULT NULL COMMENT '商品详情图片(JSON数组)' AFTER volume");
            console.log('   ✓ 添加 detail_images 字段');
        } else {
            console.log('   - detail_images 字段已存在');
        }

        // 检查并添加 express_template 字段
        const [expressTemplateExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'express_template'");
        if (expressTemplateExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN express_template VARCHAR(100) DEFAULT NULL COMMENT '快递模板' AFTER detail_images");
            console.log('   ✓ 添加 express_template 字段');
        } else {
            console.log('   - express_template 字段已存在');
        }

        // 检查并添加 if_free_shipping 字段
        const [ifFreeShippingExists] = await connection.query("SHOW COLUMNS FROM products LIKE 'if_free_shipping'");
        if (ifFreeShippingExists.length === 0) {
            await connection.query("ALTER TABLE products ADD COLUMN if_free_shipping TINYINT(1) DEFAULT 0 COMMENT '是否包邮(0否/1是)' AFTER express_template");
            console.log('   ✓ 添加 if_free_shipping 字段');
        } else {
            console.log('   - if_free_shipping 字段已存在');
        }

        console.log('\n========================================');
        console.log('数据库迁移完成！');
        console.log('========================================\n');

    } catch (error) {
        console.error('数据库迁移失败:', error);
    } finally {
        await connection.end();
    }
}

runMigrations();
