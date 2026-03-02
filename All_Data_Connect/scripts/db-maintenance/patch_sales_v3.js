const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');

// 1. 添加导入语句
if (!content.includes('date-utils')) {
    content = content.replace(
        "const { query, pool } = require('../config/database');",
        "const { query, pool } = require('../config/database');\nconst { getUTC8DateString, getWeekStartDate, getUTC8YearMonth, getUTC8Year } = require('../utils/date-utils');"
    );
    console.log('✓ 导入已添加');
}

// 2. 在第一个API中添加日期计算
content = content.replace(
    "const now = new Date();\n        const todayDate = now.toISOString().split('T')[0];\n        const currentYearMonth = now.toISOString().slice(0, 7);\n        const currentYear = now.getFullYear();",
    "// 使用 UTC+8 时区\n        const todayDate = getUTC8DateString();\n        const currentYearMonth = getUTC8YearMonth();\n        const currentYear = getUTC8Year();\n        const weekStartStr = getWeekStartDate();"
);
console.log('✓ 日期计算已更新');

fs.writeFileSync(file, content);
console.log('\n文件已保存');
