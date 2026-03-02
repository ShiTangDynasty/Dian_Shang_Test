const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedProductSkus() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'shopping_website_one',
        charset: 'utf8mb4'
    });

    try {
        console.log('开始为现有商品生成SKU数据...\n');

        const [products] = await connection.query('SELECT id, name, category_id, price, stock FROM products');
        console.log(`找到 ${products.length} 个商品\n`);

        for (const product of products) {
            const [existingSkus] = await connection.query('SELECT id FROM product_skus WHERE product_id = ?', [product.id]);
            if (existingSkus.length > 0) {
                console.log(`商品 [${product.id}] ${product.name} - 已有SKU，跳过`);
                continue;
            }

            const skus = generateSkusForProduct(product);

            if (skus.length > 0) {
                const values = skus.map(sku => [
                    product.id,
                    sku.sku_name,
                    JSON.stringify(sku.sku_specs),
                    sku.price,
                    sku.original_price,
                    sku.stock,
                    sku.barcode,
                    sku.sku_image,
                    sku.status
                ]);

                const placeholders = values.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
                const flatValues = values.flat();

                await connection.query(
                    `INSERT INTO product_skus (product_id, sku_name, sku_specs, price, original_price, stock, barcode, sku_image, status) VALUES ${placeholders}`,
                    flatValues
                );

                console.log(`✓ 商品 [${product.id}] ${product.name} - 添加了 ${skus.length} 个SKU`);
            }
        }

        console.log('\n========================================');
        console.log('SKU数据填充完成！');
        console.log('========================================\n');

        const [stats] = await connection.query(`
            SELECT p.name as product_name, COUNT(s.id) as sku_count
            FROM products p
            LEFT JOIN product_skus s ON p.id = s.product_id
            GROUP BY p.id, p.name
            ORDER BY sku_count DESC
        `);

        console.log('商品SKU统计：');
        console.log('-----------------------------------');
        let totalSkus = 0;
        stats.forEach(s => {
            console.log(`${s.product_name}: ${s.sku_count} 个SKU`);
            totalSkus += s.sku_count;
        });
        console.log('-----------------------------------');
        console.log(`总计: ${totalSkus} 个SKU`);

    } catch (error) {
        console.error('填充SKU数据失败:', error);
    } finally {
        await connection.end();
    }
}

function generateSkusForProduct(product) {
    const basePrice = parseFloat(product.price) || 100;
    const baseStock = parseInt(product.stock) || 100;
    const categoryId = product.category_id;
    const productName = product.name.toLowerCase();

    // 电视/家用电器 - 按尺寸
    if ([11, 12, 13, 14, 15, 16].includes(categoryId)) {
        if (productName.includes('iphone') || productName.includes('手机') || productName.includes('ipad') || productName.includes('macbook') || productName.includes('airpods') || productName.includes('watch') || productName.includes('电脑') || productName.includes('平板')) {
            if (productName.includes('iphone') || productName.includes('手机')) {
                return [
                    { sku_name: '256GB', sku_specs: { '存储': '256GB' }, price: basePrice, original_price: basePrice * 1.1, stock: Math.floor(baseStock * 0.4), barcode: `${Date.now()}-256`, status: '在售' },
                    { sku_name: '512GB', sku_specs: { '存储': '512GB' }, price: basePrice * 1.15, original_price: basePrice * 1.25, stock: Math.floor(baseStock * 0.35), barcode: `${Date.now()}-512`, status: '在售' },
                    { sku_name: '1TB', sku_specs: { '存储': '1TB' }, price: basePrice * 1.3, original_price: basePrice * 1.4, stock: Math.floor(baseStock * 0.25), barcode: `${Date.now()}-1TB`, status: '在售' }
                ];
            }
            if (productName.includes('macbook') || productName.includes('电脑') || productName.includes('笔记本')) {
                return [
                    { sku_name: '16GB+512GB', sku_specs: { '配置': '16GB+512GB' }, price: basePrice, original_price: basePrice * 1.1, stock: Math.floor(baseStock * 0.4), barcode: `${Date.now()}-512`, status: '在售' },
                    { sku_name: '16GB+1TB', sku_specs: { '配置': '16GB+1TB' }, price: basePrice * 1.15, original_price: basePrice * 1.25, stock: Math.floor(baseStock * 0.35), barcode: `${Date.now()}-1TB`, status: '在售' },
                    { sku_name: '32GB+1TB', sku_specs: { '配置': '32GB+1TB' }, price: basePrice * 1.3, original_price: basePrice * 1.4, stock: Math.floor(baseStock * 0.25), barcode: `${Date.now()}-32-1TB`, status: '在售' }
                ];
            }
            if (productName.includes('airpods') || productName.includes('耳机')) {
                return [
                    { sku_name: '标准版', sku_specs: { '版本': '标准版' }, price: basePrice * 0.9, original_price: basePrice, stock: Math.floor(baseStock * 0.5), barcode: `${Date.now()}-1`, status: '在售' },
                    { sku_name: '无线充电版', sku_specs: { '版本': '无线充电版' }, price: basePrice, original_price: basePrice * 1.1, stock: Math.floor(baseStock * 0.5), barcode: `${Date.now()}-2`, status: '在售' }
                ];
            }
            if (productName.includes('ipad') || productName.includes('平板')) {
                return [
                    { sku_name: '64GB', sku_specs: { '存储': '64GB' }, price: basePrice, original_price: basePrice * 1.1, stock: Math.floor(baseStock * 0.4), barcode: `${Date.now()}-64`, status: '在售' },
                    { sku_name: '256GB', sku_specs: { '存储': '256GB' }, price: basePrice * 1.3, original_price: basePrice * 1.4, stock: Math.floor(baseStock * 0.35), barcode: `${Date.now()}-256`, status: '在售' },
                    { sku_name: '512GB', sku_specs: { '存储': '512GB' }, price: basePrice * 1.5, original_price: basePrice * 1.6, stock: Math.floor(baseStock * 0.25), barcode: `${Date.now()}-512`, status: '在售' }
                ];
            }
            if (productName.includes('watch') || productName.includes('手表')) {
                return [
                    { sku_name: 'GPS 45mm', sku_specs: { '版本': 'GPS', '尺寸': '45mm' }, price: basePrice * 0.85, original_price: basePrice, stock: Math.floor(baseStock * 0.4), barcode: `${Date.now()}-GPS-45`, status: '在售' },
                    { sku_name: 'GPS+蜂窝 45mm', sku_specs: { '版本': 'GPS+蜂窝', '尺寸': '45mm' }, price: basePrice, original_price: basePrice * 1.15, stock: Math.floor(baseStock * 0.35), barcode: `${Date.now()}-LTE-45`, status: '在售' },
                    { sku_name: 'GPS 41mm', sku_specs: { '版本': 'GPS', '尺寸': '41mm' }, price: basePrice * 0.85, original_price: basePrice, stock: Math.floor(baseStock * 0.25), barcode: `${Date.now()}-GPS-41`, status: '在售' }
                ];
            }
        }
    }

    // 服饰鞋包 - 24-28
    if ([24, 25, 26, 27, 28].includes(categoryId)) {
        if (productName.includes('夹克') || productName.includes('外套') || productName.includes('男装')) {
            return [
                { sku_name: '黑色 M', sku_specs: { '颜色': '黑色', '尺码': 'M' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.25), barcode: `JKT-B-${Date.now()}-M`, status: '在售' },
                { sku_name: '黑色 L', sku_specs: { '颜色': '黑色', '尺码': 'L' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.3), barcode: `JKT-B-${Date.now()}-L`, status: '在售' },
                { sku_name: '黑色 XL', sku_specs: { '颜色': '黑色', '尺码': 'XL' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.25), barcode: `JKT-B-${Date.now()}-XL`, status: '在售' },
                { sku_name: '灰色 M', sku_specs: { '颜色': '灰色', '尺码': 'M' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.1), barcode: `JKT-G-${Date.now()}-M`, status: '在售' },
                { sku_name: '灰色 L', sku_specs: { '颜色': '灰色', '尺码': 'L' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.1), barcode: `JKT-G-${Date.now()}-L`, status: '在售' }
            ];
        }
        if (productName.includes('连衣裙') || productName.includes('女装')) {
            return [
                { sku_name: '红色 S', sku_specs: { '颜色': '红色', '尺码': 'S' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.2), barcode: `DRS-R-${Date.now()}-S`, status: '在售' },
                { sku_name: '红色 M', sku_specs: { '颜色': '红色', '尺码': 'M' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.3), barcode: `DRS-R-${Date.now()}-M`, status: '在售' },
                { sku_name: '红色 L', sku_specs: { '颜色': '红色', '尺码': 'L' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.25), barcode: `DRS-R-${Date.now()}-L`, status: '在售' },
                { sku_name: '黑色 S', sku_specs: { '颜色': '黑色', '尺码': 'S' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.15), barcode: `DRS-B-${Date.now()}-S`, status: '在售' },
                { sku_name: '黑色 M', sku_specs: { '颜色': '黑色', '尺码': 'M' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.1), barcode: `DRS-B-${Date.now()}-M`, status: '在售' }
            ];
        }
        if (productName.includes('牛仔裤') || productName.includes('牛仔')) {
            return [
                { sku_name: '蓝色 30', sku_specs: { '颜色': '蓝色', '尺码': '30' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.2), barcode: `JNS-B-${Date.now()}-30`, status: '在售' },
                { sku_name: '蓝色 32', sku_specs: { '颜色': '蓝色', '尺码': '32' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.3), barcode: `JNS-B-${Date.now()}-32`, status: '在售' },
                { sku_name: '蓝色 34', sku_specs: { '颜色': '蓝色', '尺码': '34' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.3), barcode: `JNS-B-${Date.now()}-34`, status: '在售' },
                { sku_name: '蓝色 36', sku_specs: { '颜色': '蓝色', '尺码': '36' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.2), barcode: `JNS-B-${Date.now()}-36`, status: '在售' }
            ];
        }
        if (productName.includes('针织衫') || productName.includes('毛衣')) {
            return [
                { sku_name: '米色 M', sku_specs: { '颜色': '米色', '尺码': 'M' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.3), barcode: `SWT-B-${Date.now()}-M`, status: '在售' },
                { sku_name: '米色 L', sku_specs: { '颜色': '米色', '尺码': 'L' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.35), barcode: `SWT-B-${Date.now()}-L`, status: '在售' },
                { sku_name: '米色 XL', sku_specs: { '颜色': '米色', '尺码': 'XL' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.35), barcode: `SWT-B-${Date.now()}-XL`, status: '在售' }
            ];
        }
    }

    // 食品生鲜 - 41-44
    if ([41, 42, 43, 44].includes(categoryId)) {
        if (productName.includes('车厘子') || productName.includes('樱桃') || productName.includes('水果')) {
            return [
                { sku_name: 'JJ级 1kg', sku_specs: { '等级': 'JJ级', '规格': '1kg' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.4), barcode: `CHERRY-JJ-${Date.now()}`, status: '在售' },
                { sku_name: 'JJJ级 1kg', sku_specs: { '等级': 'JJJ级', '规格': '1kg' }, price: basePrice * 1.3, original_price: basePrice * 1.5, stock: Math.floor(baseStock * 0.35), barcode: `CHERRY-JJJ-${Date.now()}`, status: '在售' },
                { sku_name: 'JJJJ级 1kg', sku_specs: { '等级': 'JJJJ级', '规格': '1kg' }, price: basePrice * 1.6, original_price: basePrice * 1.8, stock: Math.floor(baseStock * 0.25), barcode: `CHERRY-JJJJ-${Date.now()}`, status: '在售' }
            ];
        }
        if (productName.includes('牛奶')) {
            return [
                { sku_name: '原味 1L*12盒', sku_specs: { '口味': '原味', '规格': '1L*12盒' }, price: basePrice, original_price: basePrice * 1.15, stock: Math.floor(baseStock * 0.5), barcode: `MILK-${Date.now()}-1`, status: '在售' },
                { sku_name: '低脂 1L*12盒', sku_specs: { '口味': '低脂', '规格': '1L*12盒' }, price: basePrice * 1.1, original_price: basePrice * 1.25, stock: Math.floor(baseStock * 0.3), barcode: `MILK-${Date.now()}-2`, status: '在售' },
                { sku_name: '有机 1L*12盒', sku_specs: { '口味': '有机', '规格': '1L*12盒' }, price: basePrice * 1.4, original_price: basePrice * 1.6, stock: Math.floor(baseStock * 0.2), barcode: `MILK-${Date.now()}-3`, status: '在售' }
            ];
        }
        if (productName.includes('坚果') || productName.includes('礼盒')) {
            return [
                { sku_name: '混合坚果 500g', sku_specs: { '类型': '混合坚果', '规格': '500g' }, price: basePrice * 0.8, original_price: basePrice, stock: Math.floor(baseStock * 0.4), barcode: `NUT-${Date.now()}-500`, status: '在售' },
                { sku_name: '混合坚果 1000g', sku_specs: { '类型': '混合坚果', '规格': '1000g' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.35), barcode: `NUT-${Date.now()}-1K`, status: '在售' },
                { sku_name: '豪华礼盒装', sku_specs: { '类型': '豪华礼盒装', '规格': '1500g' }, price: basePrice * 1.5, original_price: basePrice * 1.8, stock: Math.floor(baseStock * 0.25), barcode: `NUT-${Date.now()}-BOX`, status: '在售' }
            ];
        }
        if (productName.includes('燕窝')) {
            return [
                { sku_name: '6瓶装 经典版', sku_specs: { '规格': '6瓶装', '版本': '经典版' }, price: basePrice, original_price: basePrice * 1.25, stock: Math.floor(baseStock * 0.5), barcode: `BIRD-${Date.now()}-1`, status: '在售' },
                { sku_name: '6瓶装 尊享版', sku_specs: { '规格': '6瓶装', '版本': '尊享版' }, price: basePrice * 1.3, original_price: basePrice * 1.5, stock: Math.floor(baseStock * 0.3), barcode: `BIRD-${Date.now()}-2`, status: '在售' },
                { sku_name: '12瓶装 礼盒版', sku_specs: { '规格': '12瓶装', '版本': '礼盒版' }, price: basePrice * 1.8, original_price: basePrice * 2.0, stock: Math.floor(baseStock * 0.2), barcode: `BIRD-${Date.now()}-3`, status: '在售' }
            ];
        }
    }

    // 图书音像 - 48-50
    if ([48, 49, 50].includes(categoryId)) {
        return [
            { sku_name: '平装版', sku_specs: { '版本': '平装版' }, price: basePrice, original_price: basePrice * 1.2, stock: Math.floor(baseStock * 0.6), barcode: `BOOK-${Date.now()}-1`, status: '在售' },
            { sku_name: '精装版', sku_specs: { '版本': '精装版' }, price: basePrice * 1.5, original_price: basePrice * 1.8, stock: Math.floor(baseStock * 0.3), barcode: `BOOK-${Date.now()}-2`, status: '在售' },
            { sku_name: '收藏版', sku_specs: { '版本': '收藏版' }, price: basePrice * 2.0, original_price: basePrice * 2.5, stock: Math.floor(baseStock * 0.1), barcode: `BOOK-${Date.now()}-3`, status: '在售' }
        ];
    }

    // 家居日用 - 29-32
    if ([29, 30, 31, 32].includes(categoryId)) {
        if (productName.includes('沙发')) {
            return [
                { sku_name: '米色 三人座', sku_specs: { '颜色': '米色', '尺寸': '三人座' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.4), barcode: `SOFA-B-${Date.now()}`, status: '在售' },
                { sku_name: '米色 四人座', sku_specs: { '颜色': '米色', '尺寸': '四人座' }, price: basePrice * 1.3, original_price: basePrice * 1.6, stock: Math.floor(baseStock * 0.3), barcode: `SOFA-B4-${Date.now()}`, status: '在售' },
                { sku_name: '灰色 三人座', sku_specs: { '颜色': '灰色', '尺寸': '三人座' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.2), barcode: `SOFA-G-${Date.now()}`, status: '在售' },
                { sku_name: '灰色 四人座', sku_specs: { '颜色': '灰色', '尺寸': '四人座' }, price: basePrice * 1.3, original_price: basePrice * 1.6, stock: Math.floor(baseStock * 0.1), barcode: `SOFA-G4-${Date.now()}`, status: '在售' }
            ];
        }
        if (productName.includes('床垫')) {
            return [
                { sku_name: '180x200cm 标准版', sku_specs: { '尺寸': '180x200cm', '版本': '标准版' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.4), barcode: `BED-${Date.now()}-1`, status: '在售' },
                { sku_name: '180x200cm 豪华版', sku_specs: { '尺寸': '180x200cm', '版本': '豪华版' }, price: basePrice * 1.4, original_price: basePrice * 1.7, stock: Math.floor(baseStock * 0.35), barcode: `BED-${Date.now()}-2`, status: '在售' },
                { sku_name: '150x200cm 标准版', sku_specs: { '尺寸': '150x200cm', '版本': '标准版' }, price: basePrice * 0.85, original_price: basePrice * 1.1, stock: Math.floor(baseStock * 0.25), barcode: `BED-S-${Date.now()}`, status: '在售' }
            ];
        }
        if (productName.includes('灯具') || productName.includes('灯')) {
            return [
                { sku_name: '客厅灯套装', sku_specs: { '类型': '客厅灯套装' }, price: basePrice, original_price: basePrice * 1.3, stock: Math.floor(baseStock * 0.4), barcode: `LAMP-${Date.now()}-1`, status: '在售' },
                { sku_name: '卧室灯套装', sku_specs: { '类型': '卧室灯套装' }, price: basePrice * 0.6, original_price: basePrice * 0.8, stock: Math.floor(baseStock * 0.3), barcode: `LAMP-${Date.now()}-2`, status: '在售' },
                { sku_name: '全屋套装', sku_specs: { '类型': '全屋套装' }, price: basePrice * 1.5, original_price: basePrice * 1.8, stock: Math.floor(baseStock * 0.3), barcode: `LAMP-${Date.now()}-3`, status: '在售' }
            ];
        }
    }

    // 默认
    return [
        {
            sku_name: '标准版',
            sku_specs: { '版本': '标准版' },
            price: basePrice,
            original_price: basePrice * 1.2,
            stock: baseStock,
            barcode: `SKU-${Date.now()}-1`,
            status: '在售'
        }
    ];
}

seedProductSkus();
