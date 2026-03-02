const { query } = require('../../config/database');

async function createNewTable() {
    try {
        console.log('Dropping old table...');
        await query('DROP TABLE IF EXISTS yearly_sales');

        console.log('Creating new table...');
        const sql = "CREATE TABLE yearly_sales (" +
            "id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, " +
            "`year` INT UNSIGNED NOT NULL, " +
            "product_id INT UNSIGNED NOT NULL, " +
            "merchant_id INT UNSIGNED DEFAULT NULL, " +
            "category_id INT UNSIGNED DEFAULT NULL, " +
            "total_quantity INT UNSIGNED NOT NULL DEFAULT 0, " +
            "total_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00, " +
            "order_count INT UNSIGNED NOT NULL DEFAULT 0, " +
            "customer_count INT UNSIGNED NOT NULL DEFAULT 0, " +
            "avg_price DECIMAL(10,2) NOT NULL DEFAULT 0.00, " +
            "max_single_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00, " +
            "min_single_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00, " +
            "first_sale_month VARCHAR(7) DEFAULT NULL, " +
            "last_sale_month VARCHAR(7) DEFAULT NULL, " +
            "months_with_sales INT UNSIGNED NOT NULL DEFAULT 0, " +
            "is_current_year TINYINT(1) NOT NULL DEFAULT 0, " +
            "created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, " +
            "updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, " +
            "UNIQUE KEY uk_year_product (`year`, product_id), " +
            "INDEX idx_year (`year`), " +
            "INDEX idx_product (product_id), " +
            "INDEX idx_product_year (product_id, `year`), " +
            "INDEX idx_merchant (merchant_id, `year`) " +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

        await query(sql);
        console.log('New table created!');

        // Show structure
        const structure = await query('DESCRIBE yearly_sales');
        console.log('\nNew table structure:');
        structure.forEach(f => console.log(`  ${f.Field}: ${f.Type}`));

    } catch (error) {
        console.error('Error:', error.message);
    }
    process.exit(0);
}

createNewTable();
