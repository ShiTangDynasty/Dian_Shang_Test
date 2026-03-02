const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');

// 修复月份查询 - 使用参数
content = content.replace(
    `WHERE product_id = ? AND \\\`year_month\\\` = DATE_FORMAT(CURDATE(), '%Y-%m')
        \`;
        const [monthAggResult] = await query(monthAggSql, [productId]);`,
    `WHERE product_id = ? AND \\\`year_month\\\` = ?
        \`;
        const [monthAggResult] = await query(monthAggSql, [productId, currentYearMonth]);`
);

fs.writeFileSync(file, content);
console.log('Done');
