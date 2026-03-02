const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');
let modified = false;

// 1. 添加导入
const importOld = `const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');`;

const importNew = `const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');
const { getUTC8DateString, getWeekStartDate, getUTC8YearMonth, getUTC8Year } = require('../utils/date-utils');`;

if (content.includes(importOld) && !content.includes('date-utils')) {
    content = content.replace(importOld, importNew);
    modified = true;
    console.log('✓ 1. 导入语句已添加');
}

// 2. 替换第一个API的日期计算 (line 13-16)
const oldCalc = `        const now = new Date();
        const todayDate = now.toISOString().split('T')[0];
        const currentYearMonth = now.toISOString().slice(0, 7);
        const currentYear = now.getFullYear();`;

const newCalc = `        // 使用 UTC+8 时区计算日期
        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();
        const currentYear = getUTC8Year();
        const weekStartStr = getWeekStartDate();`;

if (content.includes(oldCalc)) {
    content = content.replace(oldCalc, newCalc);
    modified = true;
    console.log('✓ 2. 第1处日期计算已更新');
}

// 3. 替换本周查询的日期计算 - 使用变量而不是MySQL函数
// 第一次出现: const weekStart = 'DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)'
const oldWeekCalc = `const weekStart = 'DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)'`;
const newWeekCalc = `// 本周从周一开始，计算使用JavaScript`;

if (content.includes(oldWeekCalc)) {
    content = content.replace(oldWeekCalc, newWeekCalc);
    modified = true;
    console.log('✓ 3. 本周计算方式已更新');
}

// 4. 替换本周的WHERE条件 - 使用weekStartStr变量
// 第一次出现: WHERE product_id = ? AND sale_date >= ${weekStart}
const oldWeekWhere = `WHERE product_id = ? AND sale_date >= \${weekStart}`;
const newWeekWhere = `WHERE product_id = ? AND sale_date >= ?`;

if (content.includes(oldWeekWhere)) {
    content = content.replace(oldWeekWhere, newWeekWhere);
    modified = true;
    console.log('✓ 4. 本周查询条件已更新');
}

// 5. 更新响应数据 - 添加 weekStartStr
const oldWeekResponse = `this_week: {
                sales: weekAggResult.week_sales || 0,
                amount: parseFloat(weekAggResult.week_amount || 0).toFixed(2),
                start_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],`;
const newWeekResponse = `this_week: {
                sales: weekAggResult.week_sales || 0,
                amount: parseFloat(weekAggResult.week_amount || 0).toFixed(2),
                start_date: weekStartStr,`;

if (content.includes(oldWeekResponse)) {
    content = content.replace(oldWeekResponse, newWeekResponse);
    modified = true;
    console.log('✓ 5. 本周响应数据已更新');
}

// 6. 添加参数到查询
// 需要在 query 调用时添加 weekStartStr 参数
// 第一次 weekAggSql 调用
const oldQuery1 = `const [weekAggResult] = await query(weekAggSql, [productId]);`;
const newQuery1 = `const [weekAggResult] = await query(weekAggSql, [productId, weekStartStr]);`;

if (content.includes(oldQuery1)) {
    content = content.replace(oldQuery1, newQuery1);
    modified = true;
    console.log('✓ 6. 第1处查询参数已添加');
}

fs.writeFileSync(file, content);

if (modified) {
    console.log('\n=== 补丁已应用 ===');
} else {
    console.log('\n未找到需要修改的内容，可能已经修改过');
}
