const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');
let changes = 0;

// 1. 修复第2个API (batch) - 替换日期计算
const oldCalc2 = `const todayDate = now.toISOString().split('T')[0];
        const currentYearMonth = now.toISOString().slice(0, 7);

        // 本周开始（从周日开始）
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        const weekStartStr = weekStart.toISOString().split('T')[0];`;

const newCalc2 = `// 使用UTC+8时区
        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();
        const weekStartStr = getWeekStartDate();`;

if (content.includes(oldCalc2)) {
    content = content.replace(oldCalc2, newCalc2);
    changes++;
    console.log('✓ 修复第2个API的日期计算');
}

// 2. 修复第3个API
const oldCalc3 = `const todayDate = now.toISOString().split('T')[0];
        const currentYearMonth = now.toISOString().slice(0, 7);

        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        const weekStartStr = weekStart.toISOString().split('T')[0];`;

const newCalc3 = `// 使用UTC+8时区
        const todayDate = getUTC8DateString();
        const currentYearMonth = getUTC8YearMonth();
        const weekStartStr = getWeekStartDate();`;

if (content.includes(oldCalc3)) {
    content = content.replace(oldCalc3, newCalc3);
    changes++;
    console.log('✓ 修复第3个API的日期计算');
}

fs.writeFileSync(file, content);
console.log(`\n共修复 ${changes} 处`);
