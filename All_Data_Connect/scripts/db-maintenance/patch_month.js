const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');

// 修复本月查询 - 使用UTC+8年月而不是CURDATE()
content = content.replace(
    `WHERE product_id = ? AND \`year_month\` = DATE_FORMAT(CURDATE(), '%Y-%m')`,
    `WHERE product_id = ? AND \`year_month\` = ?`
);
console.log('✓ 月份查询已修复');

fs.writeFileSync(file, content);
console.log('文件已保存');
