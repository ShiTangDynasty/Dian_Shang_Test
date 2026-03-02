const { query } = require('../../config/database');

async function analyze() {
    try {
        console.log('=== yearly_sales 表结构 ===');
        const structure = await query('DESCRIBE yearly_sales');
        structure.forEach(f => console.log(`  ${f.Field}: ${f.Type}`));

        console.log('\n=== 样本数据 ===');
        const sample = await query('SELECT * FROM yearly_sales LIMIT 3');
        console.log(sample);

    } catch (error) {
        console.error('Error:', error.message);
    }
    process.exit(0);
}

analyze();
