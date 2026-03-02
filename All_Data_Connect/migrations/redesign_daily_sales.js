/**
 * Redesign daily_sales table
 * Target: Accurately track daily sales for each product
 */

const { query } = require('../config/database');

async function up() {
    console.log('\n========== Redesign daily_sales table ==========\n');

    try {
        // Drop old table
        console.log('1. Dropping old table...');
        await query(`DROP TABLE IF EXISTS daily_sales`);
        console.log('   - Old table dropped');

        // Create new table
        console.log('\n2. Creating new table...');
        const createSQL = `
            CREATE TABLE daily_sales (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT,

                sale_date DATE NOT NULL,
                product_id INT UNSIGNED NOT NULL,
                merchant_id INT UNSIGNED DEFAULT NULL,
                category_id INT UNSIGNED DEFAULT NULL,

                total_quantity INT UNSIGNED NOT NULL DEFAULT 0,
                total_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
                order_count INT UNSIGNED NOT NULL DEFAULT 0,
                customer_count INT UNSIGNED NOT NULL DEFAULT 0,

                avg_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
                max_single_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
                min_single_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,

                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

                UNIQUE KEY uk_date_product (sale_date, product_id),

                INDEX idx_date (sale_date),
                INDEX idx_product (product_id),
                INDEX idx_product_date (product_id, sale_date),
                INDEX idx_merchant (merchant_id, sale_date),
                INDEX idx_category (category_id, sale_date),

                COMMENT 'Daily sales aggregation table'
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;

        await query(createSQL);
        console.log('   - New table created');

        // Show structure
        console.log('\n3. New table structure:');
        const structure = await query(`DESCRIBE daily_sales`);
        structure.forEach(f => {
            console.log(`   - ${f.Field}: ${f.Type}`);
        });

        console.log('\n========== Design complete ==========\n');
    } catch (error) {
        console.error('Error:', error.message);
        throw error;
    }
}

// Execute
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('Done');
            process.exit(0);
        } catch (error) {
            console.error('Failed:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up };
