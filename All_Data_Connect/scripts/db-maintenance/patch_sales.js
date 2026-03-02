const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');

// 添加导入
const importOld = `const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');`;

const importNew = `const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');
const { getUTC8DateString, getWeekStartDate, getUTC8YearMonth, getUTC8Year } = require('../utils/date-utils');`;

if (content.includes(importOld)) {
    content = content.replace(importOld, importNew);
    console.log('✓ 导入语句已添加');
} else if (content.includes("require('../utils/date-utils')")) {
    console.log('✓ 导入已存在');
} else {
    console.log('✗ 未找到导入位置');
}

// 替换日期计算逻辑 - 使用UTC+8
const oldCalc = `const now = new Date();
        const todayDate = now.toISOString().split('T')[0];
        const currentYearMonth = now.toISOString().slice(0, 7);
        const currentYear = now.getFullYear();`;

const newCalc = `// 使用 UTC+8 时区计算日期
        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();
        const currentYear = getUTC8Year();
        const weekStartStr = getWeekStartDate();`;

if (content.includes(oldCalc)) {
    content = content.replace(oldCalc, newCalc);
    console.log('✓ 日期计算已更新');
} else {
    console.log('✗ 未找到日期计算代码');
}

// 替换本周开始日期的计算方式 - 第一次出现
const oldWeekCalc1 = `const weekStart = 'DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)';`;
const newWeekCalc1 = `// 本周从周一开始`;

if (content.includes(oldWeekCalc1)) {
    content = content.replace(oldWeekCalc1, newWeekCalc1);
    console.log('✓ 本周计算方式已更新(第1处)');
}

// 替换本周查询条件
const oldWeekQuery = `WHERE product_id = ? AND sale_date >= ${weekStart}`;
const newWeekQuery = `WHERE product_id = ? AND sale_date >= '${weekStartStr}'`;

if (content.includes(oldWeekQuery)) {
    content = content.replace(oldWeekQuery, newWeekQuery);
    console.log('✓ 本周查询条件已更新');
}

fs.writeFileSync(file, content);
console.log('\n文件已更新!');
