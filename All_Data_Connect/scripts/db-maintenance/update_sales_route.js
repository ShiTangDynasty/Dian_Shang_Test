const fs = require('fs');

const path = require('path');
const file = path.join(__dirname, '../../routes/sales.js');
let content = fs.readFileSync(file, 'utf8');

// Note: The original file uses actual backticks, not escaped ones
const oldStr = `} else if (type === 'all') {
            await aggregator.rebuildAllHistoricalData();
            res.json({
                success: true,
                message: \`所有历史数据重建完成\`
            });
        } else {
            res.status(400).json({
                success: false,
                message: '无效的重建类型 (type: daily/monthly/all)'
            });`;

// Fixed: use actual backticks
const newStr = `} else if (type === 'yearly') {
            // 重建年度销量数据
            const targetYear = parseInt(req.body.year) || new Date().getFullYear();
            const result = await aggregator.aggregateYearlySales(targetYear);
            res.json({
                success: true,
                message: \`年度销量(\${targetYear}年)重建完成\`,
                data: result
            });
        } else if (type === 'all') {
            await aggregator.rebuildAllHistoricalData();
            res.json({
                success: true,
                message: \`所有历史数据重建完成\`
            });
        } else {
            res.status(400).json({
                success: false,
                message: '无效的重建类型 (type: daily/monthly/yearly/all)'
            });`;

if (content.includes(oldStr)) {
    content = content.replace(oldStr, newStr);
    fs.writeFileSync(file, content);
    console.log('File updated successfully');
} else {
    console.log('Old string not found');
    // Try to show what's around line 824
    const lines = content.split('\n');
    console.log('Content around line 824:');
    for (let i = 823; i < Math.min(835, lines.length); i++) {
        console.log(`${i+1}: [${lines[i]}]`);
    }
}
