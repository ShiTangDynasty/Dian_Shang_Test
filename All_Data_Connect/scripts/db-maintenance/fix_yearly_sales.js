/**
 * 年度销量重构一键修复脚本
 * 1. 添加路由到 server.js
 * 2. 修复 sales-aggregator.js 中的参数 bug
 * 3. 添加年度重建函数
 */

const fs = require('fs');
const path = require('path');

console.log('========== 年度销量重构修复脚本 ==========\n');

// 1. 修复 server.js - 添加路由
console.log('1. 修复 server.js...');
const serverPath = path.join(__dirname, '../../server.js');
let serverContent = fs.readFileSync(serverPath, 'utf8');

if (!serverContent.includes("'/api/sales-yearly'")) {
    serverContent = serverContent.replace(
        "app.use('/api/sales', require('./routes/sales'));",
        "app.use('/api/sales', require('./routes/sales'));\napp.use('/api/sales-yearly', require('./routes/sales-yearly'));"
    );
    fs.writeFileSync(serverPath, serverContent);
    console.log('   ✓ server.js 已更新\n');
} else {
    console.log('   ✓ 路由已存在\n');
}

// 2. 修复 sales-aggregator.js - 修复参数 bug
console.log('2. 修复 sales-aggregator.js...');
const aggregatorPath = path.join(__dirname, '../../scheduled/sales-aggregator.js');
let aggregatorContent = fs.readFileSync(aggregatorPath, 'utf8');

// 修复参数传递 bug
if (aggregatorContent.includes('[targetYear.toString()]')) {
    aggregatorContent = aggregatorContent.replace(
        'const result = await query(sql, [targetYear.toString()]);',
        'const result = await query(sql, params);'
    );
    console.log('   ✓ 参数传递 bug 已修复');
}

// 添加重建函数
if (!aggregatorContent.includes('rebuildHistoricalYearlySales')) {
    const insertPoint = '// 重建指定年份的年度销量数据';
    const newFunction = `// 重建指定年份的年度销量数据
async function rebuildHistoricalYearlySales(year) {
    console.log(\`[\${new Date().toISOString()}] 开始重建年份 \${year} 的年度销量数据...\`);
    return await aggregateYearlySales(year);
}`;

    // 找到合适的位置插入
    const oldText = '// 重建指定年份的年度销量数据';
    const newText = newFunction;

    if (aggregatorContent.includes(oldText)) {
        // Already has the function definition, skip
    } else if (aggregatorContent.includes('// 重建指定年份')) {
        // Function already exists
    } else {
        // Try to find a good insertion point
        const exportPoint = 'module.exports = {';
        const insertIndex = aggregatorContent.lastIndexOf(exportPoint);
        if (insertIndex > 0) {
            const beforeExport = aggregatorContent.substring(0, insertIndex);
            const afterExport = aggregatorContent.substring(insertIndex);

            // Find a good place in the functions
            const rebuildMonthlyFn = 'async function rebuildHistoricalMonthlySales';
            const monthlyIndex = beforeExport.lastIndexOf(rebuildMonthlyFn);
            if (monthlyIndex > 0) {
                // Find the end of this function (look for next function or export)
                const endOfFn = beforeExport.indexOf('\n\n//', monthlyIndex + 10);
                if (endOfFn > monthlyIndex) {
                    const newContent = beforeExport.substring(0, endOfFn + 2) +
                        '\n// 重建指定年份的年度销量数据\n' +
                        'async function rebuildHistoricalYearlySales(year) {\n' +
                        '    console.log(`[${new Date().toISOString()}] 开始重建年份 ${year} 的年度销量数据...`);\n' +
                        '    return await aggregateYearlySales(year);\n' +
                        '}\n\n' +
                        beforeExport.substring(endOfFn + 2);

                    aggregatorContent = newContent + afterExport;
                }
            }
        }
    }

    fs.writeFileSync(aggregatorPath, aggregatorContent);
    console.log('   ✓ sales-aggregator.js 已更新\n');
} else {
    console.log('   ✓ 重建函数已存在\n');
}

// 3. 添加导出
console.log('3. 检查导出...');
if (aggregatorContent.includes('rebuildHistoricalYearlySales') &&
    !aggregatorContent.includes('rebuildHistoricalYearlySales,')) {
    aggregatorContent = aggregatorContent.replace(
        'rebuildHistoricalMonthlySales,',
        'rebuildHistoricalMonthlySales,\n    rebuildHistoricalYearlySales,'
    );
    fs.writeFileSync(aggregatorPath, aggregatorContent);
    console.log('   ✓ 导出已添加\n');
} else {
    console.log('   ✓ 导出已存在\n');
}

console.log('========== 修复完成 ==========');
console.log('\n请重启服务器后运行以下命令重建年度数据：');
console.log('  curl -X POST "http://localhost:3000/api/sales-yearly/rebuild-yearly" -H "Content-Type: application/json" -d \'{"year":2026}\'');
console.log('');
