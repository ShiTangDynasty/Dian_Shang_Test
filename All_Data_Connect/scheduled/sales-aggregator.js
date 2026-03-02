/**
 * 销量预聚合定时任务
 * 实现每日、每月、每年的销量统计预计算
 * 支持分布式锁，防止多实例重复执行
 *
 * 使用方法：
 * 1. 安装依赖：npm install node-cron
 * 2. 在 server.js 中引入并启动：require('./scheduled/sales-aggregator').startAggregationScheduler();
 * 3. 或直接运行：node scheduled/sales-aggregator.js
 */

const { query } = require('../config/database');
const { initRedis, acquireLock, releaseLock, executeWithLockSafe, generateInstanceId } = require('../utils/redis-distributed-lock');

// 生成当前实例的唯一标识
const INSTANCE_ID = generateInstanceId();
console.log(`[调度器] 实例ID: ${INSTANCE_ID}`);

// 锁过期时间（秒）
const LOCK_EXPIRE_SECONDS = 600; // 10分钟

// 锁的key
const LOCK_KEYS = {
    DAILY: 'sales_aggregator_daily',
    MONTHLY: 'sales_aggregator_monthly',
    YEARLY: 'sales_aggregator_yearly',
    CONSISTENCY: 'sales_aggregator_consistency'
};

// 初始化 Redis 连接
initRedis().catch(err => {
    console.error('[调度器] Redis 连接失败:', err.message);
});

// 尝试加载 node-cron，如果未安装则使用模拟调度
let cron;
try {
    cron = require('node-cron');
} catch (e) {
    console.warn('node-cron 未安装，将使用内置模拟调度器');
    cron = null;
}

// =====================================================
// 工具函数：获取 UTC+8 时区的日期
// =====================================================

function getUTC8Date() {
    const now = new Date();
    // 获取 UTC+8 时区的日期
    const utc8Time = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    return utc8Time;
}

function getUTC8DateString() {
    return getUTC8Date().toISOString().split('T')[0];
}

function getUTC8YearMonth() {
    return getUTC8Date().toISOString().slice(0, 7); // YYYY-MM
}

function getUTC8Year() {
    return getUTC8Date().getFullYear();
}

// =====================================================
// 聚合任务：每日聚合
// =====================================================

async function aggregateDailySales(date = null) {
    const targetDate = date || getUTC8DateString();

    console.log(`[${new Date().toISOString()}] 开始聚合日期 ${targetDate} 的每日销量...`);

    const sql = `
        INSERT INTO daily_sales (
            sale_date, product_id, merchant_id, category_id,
            total_quantity, total_amount, order_count, customer_count,
            avg_price, max_single_amount, min_single_amount,
            created_at, updated_at
        )
        SELECT
            sr.sale_date,
            sr.product_id,
            MAX(sr.merchant_id) as merchant_id,
            MAX(p.category_id) as category_id,
            SUM(sr.quantity) as total_quantity,
            COALESCE(SUM(sr.quantity * sr.unit_price), 0) as total_amount,
            COUNT(DISTINCT sr.order_id) as order_count,
            COUNT(DISTINCT sr.order_id) as customer_count,
            COALESCE(AVG(sr.unit_price), 0) as avg_price,
            COALESCE(MAX(sr.quantity * sr.unit_price), 0) as max_single_amount,
            COALESCE(MIN(sr.quantity * sr.unit_price), 0) as min_single_amount,
            NOW() as created_at,
            NOW() as updated_at
        FROM sales_record sr
        LEFT JOIN products p ON sr.product_id = p.id
        WHERE sr.sale_date = ?
        GROUP BY sr.sale_date, sr.product_id
        ON DUPLICATE KEY UPDATE
            total_quantity = VALUES(total_quantity),
            total_amount = VALUES(total_amount),
            order_count = VALUES(order_count),
            customer_count = VALUES(customer_count),
            avg_price = VALUES(avg_price),
            max_single_amount = VALUES(max_single_amount),
            min_single_amount = VALUES(min_single_amount),
            category_id = VALUES(category_id),
            updated_at = NOW()
    `;

    try {
        const result = await query(sql, [targetDate]);
        console.log(`每日销量聚合完成，影响行数: ${result.affectedRows}`);
        return result;
    } catch (error) {
        console.error('每日销量聚合失败:', error.message);
        throw error;
    }
}

// =====================================================
// 聚合任务：每月聚合
// =====================================================

async function aggregateMonthlySales(yearMonth = null) {
    const targetMonth = yearMonth || getUTC8YearMonth();
    const currentMonth = getUTC8YearMonth();
    const today = getUTC8DateString();

    // 判断是否为当前月份，如果是则只统计到今天
    const isCurrentMonth = targetMonth === currentMonth;

    console.log(`[${new Date().toISOString()}] 开始聚合月份 ${targetMonth} 的每月销量...`);
    if (isCurrentMonth) {
        console.log(`  [注意] 当前月份，仅统计到今天(${today})的数据`);
    }

    // 构建日期条件
    let dateCondition;
    if (isCurrentMonth) {
        // 当前月份：只统计到今天为止的数据
        dateCondition = `DATE_FORMAT(sale_date, '%Y-%m') = ? AND sale_date <= ?`;
    } else {
        // 历史月份：统计整月数据
        dateCondition = `DATE_FORMAT(sale_date, '%Y-%m') = ?`;
    }

    const sql = `
        INSERT INTO monthly_sales (
            \`year_month\`, product_id, merchant_id, category_id,
            total_quantity, total_amount, order_count, customer_count,
            avg_price, max_single_amount, min_single_amount,
            first_sale_date, last_sale_date, days_with_sales, is_current_month,
            created_at, updated_at
        )
        SELECT
            DATE_FORMAT(sr.sale_date, '%Y-%m') as year_month,
            sr.product_id,
            MAX(sr.merchant_id) as merchant_id,
            MAX(p.category_id) as category_id,
            SUM(sr.quantity) as total_quantity,
            COALESCE(SUM(sr.quantity * sr.unit_price), 0) as total_amount,
            COUNT(DISTINCT sr.order_id) as order_count,
            COUNT(DISTINCT sr.order_id) as customer_count,
            COALESCE(AVG(sr.unit_price), 0) as avg_price,
            COALESCE(MAX(sr.quantity * sr.unit_price), 0) as max_single_amount,
            COALESCE(MIN(sr.quantity * sr.unit_price), 0) as min_single_amount,
            MIN(sr.sale_date) as first_sale_date,
            MAX(sr.sale_date) as last_sale_date,
            COUNT(DISTINCT DATE(sr.sale_date)) as days_with_sales,
            ? as is_current_month,
            NOW() as created_at,
            NOW() as updated_at
        FROM sales_record sr
        LEFT JOIN products p ON sr.product_id = p.id
        WHERE ${dateCondition}
        GROUP BY \`year_month\`, sr.product_id
        ON DUPLICATE KEY UPDATE
            total_quantity = VALUES(total_quantity),
            total_amount = VALUES(total_amount),
            order_count = VALUES(order_count),
            customer_count = VALUES(customer_count),
            avg_price = VALUES(avg_price),
            max_single_amount = VALUES(max_single_amount),
            min_single_amount = VALUES(min_single_amount),
            first_sale_date = VALUES(first_sale_date),
            last_sale_date = VALUES(last_sale_date),
            days_with_sales = VALUES(days_with_sales),
            is_current_month = VALUES(is_current_month),
            category_id = VALUES(category_id),
            updated_at = NOW()
    `;

    // 设置参数
    const params = isCurrentMonth ? [1, targetMonth, today] : [0, targetMonth];

    try {
        const result = await query(sql, params);
        console.log(`每月销量聚合完成，影响行数: ${result.affectedRows}`);
        return result;
    } catch (error) {
        console.error('每月销量聚合失败:', error.message);
        throw error;
    }
}

// =====================================================
// 聚合任务：每年聚合
// =====================================================

async function aggregateYearlySales(year = null) {
    const targetYear = year || getUTC8Year();
    const currentYear = getUTC8Year();
    const currentMonth = getUTC8YearMonth();

    // 判断是否为当年，如果是则只统计到当月
    const isCurrentYear = targetYear === currentYear;

    console.log(`[${new Date().toISOString()}] 开始聚合年份 ${targetYear} 的每年销量...`);
    if (isCurrentYear) {
        console.log(`  [注意] 当前年份，仅统计到本月(${currentMonth})的数据`);
    }

    let sql, params;

    if (isCurrentYear) {
        // 当年：从 monthly_sales 表汇总到当前月份的数据
        sql = `
            INSERT INTO yearly_sales (
                \`year\`, product_id, merchant_id, category_id,
                total_quantity, total_amount, order_count, customer_count,
                avg_price, max_single_amount, min_single_amount,
                first_sale_month, last_sale_month, months_with_sales, is_current_year,
                created_at, updated_at
            )
            SELECT
                ? as \`year\`,
                ms.product_id,
                MAX(ms.merchant_id) as merchant_id,
                MAX(ms.category_id) as category_id,
                SUM(ms.total_quantity) as total_quantity,
                SUM(ms.total_amount) as total_amount,
                SUM(ms.order_count) as order_count,
                SUM(ms.customer_count) as customer_count,
                AVG(ms.avg_price) as avg_price,
                MAX(ms.max_single_amount) as max_single_amount,
                MIN(ms.min_single_amount) as min_single_amount,
                MIN(ms.year_month) as first_sale_month,
                MAX(ms.year_month) as last_sale_month,
                COUNT(*) as months_with_sales,
                1 as is_current_year,
                NOW() as created_at,
                NOW() as updated_at
            FROM monthly_sales ms
            WHERE ms.year_month <= ?
            GROUP BY ms.product_id
            ON DUPLICATE KEY UPDATE
                total_quantity = VALUES(total_quantity),
                total_amount = VALUES(total_amount),
                order_count = VALUES(order_count),
                customer_count = VALUES(customer_count),
                avg_price = VALUES(avg_price),
                max_single_amount = VALUES(max_single_amount),
                min_single_amount = VALUES(min_single_amount),
                first_sale_month = VALUES(first_sale_month),
                last_sale_month = VALUES(last_sale_month),
                months_with_sales = VALUES(months_with_sales),
                is_current_year = VALUES(is_current_year),
                category_id = VALUES(category_id),
                updated_at = NOW()
        `;
        params = [targetYear, currentMonth];
    } else {
        // 历史年份：从 monthly_sales 表汇总整年数据
        sql = `
            INSERT INTO yearly_sales (
                \`year\`, product_id, merchant_id, category_id,
                total_quantity, total_amount, order_count, customer_count,
                avg_price, max_single_amount, min_single_amount,
                first_sale_month, last_sale_month, months_with_sales, is_current_year,
                created_at, updated_at
            )
            SELECT
                ? as \`year\`,
                ms.product_id,
                MAX(ms.merchant_id) as merchant_id,
                MAX(ms.category_id) as category_id,
                SUM(ms.total_quantity) as total_quantity,
                SUM(ms.total_amount) as total_amount,
                SUM(ms.order_count) as order_count,
                SUM(ms.customer_count) as customer_count,
                AVG(ms.avg_price) as avg_price,
                MAX(ms.max_single_amount) as max_single_amount,
                MIN(ms.min_single_amount) as min_single_amount,
                MIN(ms.year_month) as first_sale_month,
                MAX(ms.year_month) as last_sale_month,
                COUNT(*) as months_with_sales,
                0 as is_current_year,
                NOW() as created_at,
                NOW() as updated_at
            FROM monthly_sales ms
            WHERE ms.year_month LIKE CONCAT(?, '-%')
            GROUP BY ms.product_id
            ON DUPLICATE KEY UPDATE
                total_quantity = VALUES(total_quantity),
                total_amount = VALUES(total_amount),
                order_count = VALUES(order_count),
                customer_count = VALUES(customer_count),
                avg_price = VALUES(avg_price),
                max_single_amount = VALUES(max_single_amount),
                min_single_amount = VALUES(min_single_amount),
                first_sale_month = VALUES(first_sale_month),
                last_sale_month = VALUES(last_sale_month),
                months_with_sales = VALUES(months_with_sales),
                is_current_year = VALUES(is_current_year),
                category_id = VALUES(category_id),
                updated_at = NOW()
        `;
        params = [targetYear, targetYear];
    }

    try {
        const result = await query(sql, [targetYear.toString()]);
        console.log(`每年销量聚合完成，影响行数: ${result.affectedRows}`);
        return result;
    } catch (error) {
        console.error('每年销量聚合失败:', error.message);
        throw error;
    }
}

// =====================================================
// 数据一致性校验
// =====================================================

async function verifyDataConsistency() {
    console.log(`[${new Date().toISOString()}] 开始数据一致性校验...`);

    // 校验每日数据
    const dailyCheckSql = `
        SELECT
            sr.sale_date,
            sr.product_id,
            SUM(sr.quantity) as actual_qty,
            COALESCE(ds.total_quantity, 0) as aggregated_qty,
            ABS(SUM(sr.quantity) - COALESCE(ds.total_quantity, 0)) as diff
        FROM sales_record sr
        LEFT JOIN daily_sales ds ON sr.sale_date = ds.sale_date
            AND sr.product_id = ds.product_id
        WHERE sr.sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
        GROUP BY sr.sale_date, sr.product_id
        HAVING diff > 0
        LIMIT 10
    `;

    try {
        const dailyInconsistencies = await query(dailyCheckSql);

        if (dailyInconsistencies && dailyInconsistencies.length > 0) {
            console.warn(`发现 ${dailyInconsistencies.length} 条每日数据不一致！`);

            // 触发重新聚合
            for (const item of dailyInconsistencies) {
                await aggregateDailySales(item.sale_date);
            }
        } else {
            console.log('数据一致性校验通过');
        }

        return dailyInconsistencies || [];
    } catch (error) {
        console.error('数据一致性校验失败:', error.message);
        return [];
    }
}

// =====================================================
// 简单模拟调度器（node-cron 不可用时使用）
// =====================================================

class SimpleScheduler {
    constructor() {
        this.tasks = [];
        this.running = false;
    }

    schedule(cronExpression, task, options = {}) {
        this.tasks.push({ cronExpression, task, options });
        console.log(`[调度器] 已注册任务: ${cronExpression}`);
    }

    async start() {
        if (this.running) return;
        this.running = true;

        console.log('========================================');
        console.log('启动简单模拟调度器（每小时执行一次）');
        console.log('========================================');

        // 立即执行一次
        await runDailyAggregation.call(this);
        await verifyDataConsistency();

        // 每小时执行一次
        setInterval(async () => {
            console.log('\n========== 定时任务执行 ==========');
            try {
                await runDailyAggregation.call(this);
                await verifyDataConsistency();
            } catch (error) {
                console.error('定时任务执行失败:', error);
            }
        }, 60 * 60 * 1000); // 1小时
    }
}

// 独立函数：每日聚合任务（供调度器调用）
async function runDailyAggregation() {
    const now = new Date();
    const hour = now.getHours();

    // 每天凌晨 1 点执行
    if (hour === 1) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        await aggregateDailySales(yesterdayStr);
    }

    // 每月 1 号凌晨 2 点执行
    if (now.getDate() === 1 && hour === 2) {
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        const lastMonthStr = lastMonth.toISOString().slice(0, 7);
        await aggregateMonthlySales(lastMonthStr);
    }

    // 每年 1 月 1 日凌晨 3 点执行
    if (now.getMonth() === 0 && now.getDate() === 1 && hour === 3) {
        const lastYear = new Date();
        lastYear.setFullYear(lastYear.getFullYear() - 1);
        await aggregateYearlySales(lastYear.getFullYear());
    }
}

// =====================================================
// 定时任务调度
// =====================================================

// 带分布式锁的任务执行包装函数（使用 Redis）- 重命名避免与导入冲突
// lockKey 应该是通用的任务标识，如 'sales_aggregator_daily'
async function executeWithLockSafeSafe(lockKey, taskName, taskFn) {
    console.log(`[${taskName}] 尝试获取分布式锁...`);

    // 使用任务名作为锁key（所有实例共用同一个锁key）
    const locked = await acquireLock(lockKey, LOCK_EXPIRE_SECONDS);

    if (!locked) {
        console.log(`[${taskName}] 获取锁失败，另一实例正在执行，跳过此次任务`);
        return false;
    }

    console.log(`[${taskName}] 获取锁成功，开始执行任务`);

    try {
        await taskFn();
        console.log(`[${taskName}] 任务执行完成，释放锁`);
        return true;
    } catch (error) {
        console.error(`[${taskName}] 任务执行失败:`, error);
        return false;
    } finally {
        // 任务执行完成后释放锁
        await releaseLock(lockKey);
    }
}

function startAggregationScheduler() {
    console.log('========================================');
    console.log('启动销量聚合定时任务调度器...');
    console.log('========================================');

    if (cron) {
        // 使用 node-cron
        // 每日凌晨 1:00 执行聚合（UTC+8 时区）
        cron.schedule('0 1 * * *', async () => {
            console.log('========== 每日销量聚合任务开始 ==========');
            await executeWithLockSafe(LOCK_KEYS.DAILY, '每日聚合', async () => {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];

                await aggregateDailySales(yesterdayStr);
                await verifyDataConsistency();
            });
            console.log('========== 每日销量聚合任务结束 ==========');
        }, {
            timezone: 'Asia/Shanghai' // UTC+8 时区
        });

        // 每月 1 日凌晨 2:00 执行月度聚合
        cron.schedule('0 2 1 * *', async () => {
            console.log('========== 每月销量聚合任务开始 ==========');
            await executeWithLockSafe(LOCK_KEYS.MONTHLY, '每月聚合', async () => {
                const lastMonth = new Date();
                lastMonth.setMonth(lastMonth.getMonth() - 1);
                const lastMonthStr = lastMonth.toISOString().slice(0, 7);

                await aggregateMonthlySales(lastMonthStr);
            });
            console.log('========== 每月销量聚合任务结束 ==========');
        }, {
            timezone: 'Asia/Shanghai'
        });

        // 每年 1 月 1 日凌晨 3:00 执行年度聚合
        cron.schedule('0 3 1 1 *', async () => {
            console.log('========== 每年销量聚合任务开始 ==========');
            await executeWithLockSafe(LOCK_KEYS.YEARLY, '每年聚合', async () => {
                const lastYear = new Date();
                lastYear.setFullYear(lastYear.getFullYear() - 1);
                const lastYearNum = lastYear.getFullYear();

                await aggregateYearlySales(lastYearNum);
            });
            console.log('========== 每年销量聚合任务结束 ==========');
        }, {
            timezone: 'Asia/Shanghai'
        });

        // 每小时执行一次数据一致性检查
        cron.schedule('0 * * * *', async () => {
            console.log('========== 数据一致性检查开始 ==========');
            await executeWithLockSafe(LOCK_KEYS.CONSISTENCY, '一致性检查', async () => {
                await verifyDataConsistency();
            });
            console.log('========== 数据一致性检查结束 ==========');
        }, {
            timezone: 'Asia/Shanghai'
        });

        console.log('销量聚合定时任务调度器已启动（使用 node-cron）');
    } else {
        // 使用简单模拟调度器
        const scheduler = new SimpleScheduler();
        scheduler.start();
    }
}

// 立即执行一次聚合（初始化用）
async function runInitialAggregation() {
    console.log('========================================');
    console.log('执行初始聚合（最近 30 天）...');
    console.log('========================================');

    const now = new Date();
    for (let i = 0; i < 30; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        await aggregateDailySales(dateStr);
    }

    // 聚合月度数据
    console.log('聚合月度数据...');
    await aggregateMonthlySales();

    // 聚合年度数据
    console.log('聚合年度数据...');
    await aggregateYearlySales();

    console.log('========================================');
    console.log('初始聚合完成！');
    console.log('========================================');
}

// 如果直接运行此脚本
if (require.main === module) {
    console.log('直接运行定时任务脚本...');

    // 执行初始聚合
    runInitialAggregation()
        .then(() => {
            // 启动调度器
            startAggregationScheduler();
        })
        .catch(err => {
            console.error('初始化失败:', err);
            process.exit(1);
        });
}

// =====================================================
// 重建历史数据
// =====================================================

/**
 * 重建指定日期范围的历史每日销量数据
 * @param {string} startDate 开始日期 (YYYY-MM-DD)
 * @param {string} endDate 结束日期 (YYYY-MM-DD)
 */
async function rebuildHistoricalDailySales(startDate, endDate) {
    console.log(`[${new Date().toISOString()}] 开始重建历史每日销量数据: ${startDate} ~ ${endDate}`);

    const start = new Date(startDate);
    const end = new Date(endDate);
    let processed = 0;
    let failed = 0;

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        try {
            await aggregateDailySales(dateStr);
            processed++;
            console.log(`  - 已处理 ${dateStr}`);
        } catch (error) {
            failed++;
            console.error(`  - 处理 ${dateStr} 失败:`, error.message);
        }
    }

    console.log(`历史每日销量重建完成: 成功 ${processed} 天, 失败 ${failed} 天`);
    return { processed, failed };
}

/**
 * 重建指定月份范围的历史每月销量数据
 * @param {string} startMonth 开始月份 (YYYY-MM)
 * @param {string} endMonth 结束月份 (YYYY-MM)
 */
async function rebuildHistoricalMonthlySales(startMonth, endMonth) {
    console.log(`[${new Date().toISOString()}] 开始重建历史每月销量数据: ${startMonth} ~ ${endMonth}`);

    const start = new Date(startMonth + '-01');
    const end = new Date(endMonth + '-01');
    let processed = 0;
    let failed = 0;

    for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
        const monthStr = d.toISOString().slice(0, 7);
        try {
            await aggregateMonthlySales(monthStr);
            processed++;
            console.log(`  - 已处理 ${monthStr}`);
        } catch (error) {
            failed++;
            console.error(`  - 处理 ${monthStr} 失败:`, error.message);
        }
    }

    console.log(`历史每月销量重建完成: 成功 ${processed} 月, 失败 ${failed} 月`);
    return { processed, failed };
}

/**
 * 重建所有历史数据（最近12个月）
 */
async function rebuildAllHistoricalData() {
    const now = new Date();

    // 最近12个月
    const endMonth = now.toISOString().slice(0, 7);
    const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const startMonth = startDate.toISOString().slice(0, 7);
    const endDate = now.toISOString().split('T')[0];

    console.log('\n========== 开始重建所有历史数据 ==========');
    console.log(`日期范围: ${startDate.toISOString().split('T')[0]} ~ ${endDate}`);
    console.log(`月份范围: ${startMonth} ~ ${endMonth}`);

    // 重建每日数据
    await rebuildHistoricalDailySales(startDate.toISOString().split('T')[0], endDate);

    // 重建每月数据
    await rebuildHistoricalMonthlySales(startMonth, endMonth);

    console.log('========== 历史数据重建完成 ==========\n');
}

// 导出模块
module.exports = {
    startAggregationScheduler,
    aggregateDailySales,
    aggregateMonthlySales,
    aggregateYearlySales,
    verifyDataConsistency,
    runInitialAggregation,
    rebuildHistoricalDailySales,
    rebuildHistoricalMonthlySales,
    rebuildAllHistoricalData
};
