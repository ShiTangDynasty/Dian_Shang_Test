/**
 * 数据库迁移脚本
 * 功能：执行商户管理模块的数据库拆分迁移
 *
 * 使用方法：
 *   node run-migration.js          // 执行所有迁移
 *   node run-migration.js --dry-run // 预览迁移（不实际执行）
 *   node run-migration.js --step 1 // 只执行第1步（创建新表）
 *   node run-migration.js --step 2 // 只执行第2步（数据迁移）
 *   node run-migration.js --step 3 // 只执行第3步（验证迁移）
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// 迁移配置
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const DRY_RUN = process.argv.includes('--dry-run');
const STEP_ARG = process.argv.find(arg => arg.startsWith('--step'));
const SPECIFIC_STEP = STEP_ARG ? parseInt(STEP_ARG.split('=')[1]) : null;

// 数据库配置
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one',
    multipleStatements: true  // 允许多条语句执行
};

// 迁移步骤定义
const migrationSteps = [
    {
        step: 1,
        name: '创建新表',
        file: 'split_merchant_tables.sql',
        description: '创建 merchant_accounts 和 merchant_shops 表',
        checkTable: 'merchant_accounts'
    },
    {
        step: 2,
        name: '数据迁移',
        file: 'split_merchant_tables.sql',
        description: '从 merchants 表迁移数据到新表',
        checkTable: 'merchant_shops'
    },
    {
        step: 3,
        name: '验证迁移',
        file: 'split_merchant_tables.sql',
        description: '验证迁移结果',
        checkTable: null
    }
];

// 打印带颜色的消息
function printMessage(message, type = 'info') {
    const colors = {
        info: '\x1b[36m',    // 青色
        success: '\x1b[32m', // 绿色
        warning: '\x1b[33m', // 黄色
        error: '\x1b[31m',   // 红色
        title: '\x1b[34m'    // 蓝色
    };
    const reset = '\x1b[0m';
    console.log(`${colors[type] || colors.info}${message}${reset}`);
}

// 打印标题
function printTitle(text) {
    console.log('\n' + '='.repeat(60));
    printMessage(text, 'title');
    console.log('='.repeat(60));
}

// 检查表是否存在
async function checkTableExists(connection, tableName) {
    const [rows] = await connection.query(
        `SHOW TABLES LIKE '${tableName}'`
    );
    return rows.length > 0;
}

// 获取表记录数
async function getTableCount(connection, tableName) {
    try {
        const [rows] = await connection.query(
            `SELECT COUNT(*) as count FROM ${tableName}`
        );
        return rows[0].count;
    } catch (error) {
        return 0;
    }
}

// 执行迁移
async function runMigration() {
    let connection;

    printTitle('商户管理模块数据库迁移脚本');

    console.log('\n当前配置:');
    console.log(`  数据库主机: ${dbConfig.host}`);
    console.log(`  数据库名称: ${dbConfig.database}`);
    console.log(`  执行模式: ${DRY_RUN ? '预览（不实际执行）' : '实际执行'}`);

    if (SPECIFIC_STEP) {
        console.log(`  指定步骤: 第 ${SPECIFIC_STEP} 步`);
    }

    try {
        // 连接数据库
        printMessage('\n正在连接数据库...', 'info');
        connection = await mysql.createConnection(dbConfig);
        printMessage('数据库连接成功', 'success');

        // 获取迁移文件
        const migrationFile = path.join(MIGRATIONS_DIR, 'split_merchant_tables.sql');

        if (!fs.existsSync(migrationFile)) {
            throw new Error(`迁移文件不存在: ${migrationFile}`);
        }

        const sqlContent = fs.readFileSync(migrationFile, 'utf8');

        // 解析并执行迁移
        if (SPECIFIC_STEP) {
            await executeSpecificStep(connection, sqlContent, SPECIFIC_STEP);
        } else {
            await executeFullMigration(connection, sqlContent);
        }

        printTitle('迁移完成');

    } catch (error) {
        printMessage(`\n迁移失败: ${error.message}`, 'error');
        if (error.code === 'ER_DBACCESS_DENIED_ERROR') {
            printMessage('请检查数据库用户名和密码配置', 'warning');
        } else if (error.code === 'ECONNREFUSED') {
            printMessage('请检查数据库服务器是否运行', 'warning');
        }
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            printMessage('\n数据库连接已关闭', 'info');
        }
    }
}

// 执行完整迁移
async function executeFullMigration(connection, sqlContent) {
    // 第1步：创建新表
    if (await checkTableExists(connection, 'merchant_accounts')) {
        printMessage('\n[步骤 1] merchant_accounts 表已存在，跳过创建', 'warning');
    } else {
        printMessage('\n[步骤 1] 正在创建新表...', 'info');
        if (DRY_RUN) {
            printMessage('  [预览] 将创建 merchant_accounts 和 merchant_shops 表', 'info');
        } else {
            // 执行建表语句
            await connection.query(sqlContent.split('-- =====================================================')[1].split('-- 3. ')[0]);
            printMessage('  新表创建成功', 'success');
        }
    }

    // 第2步：数据迁移
    const accountCount = await getTableCount(connection, 'merchant_accounts');
    const merchantCount = await getTableCount(connection, 'merchants');

    if (accountCount > 0) {
        printMessage(`\n[步骤 2] merchant_accounts 已有 ${accountCount} 条记录，跳过数据迁移`, 'warning');
    } else {
        printMessage('\n[步骤 2] 正在迁移数据...', 'info');
        if (DRY_RUN) {
            printMessage(`  [预览] 将从 merchants 表（${merchantCount} 条）迁移数据`, 'info');
        } else {
            // 执行数据迁移
            const migrationPart = sqlContent.split('-- =====================================================')[2];
            // 只执行迁移部分（不执行SELECT验证）
            const migrationSql = migrationPart.split('-- =====================================================')[0];
            await connection.query(migrationSql);
            printMessage('  数据迁移成功', 'success');
        }
    }

    // 第3步：验证
    printMessage('\n[步骤 3] 验证迁移结果...', 'info');
    await verifyMigration(connection);
}

// 执行特定步骤
async function executeSpecificStep(connection, sqlContent, step) {
    const stepInfo = migrationSteps.find(s => s.step === step);
    if (!stepInfo) {
        throw new Error(`无效的步骤: ${step}`);
    }

    printMessage(`\n执行第 ${step} 步: ${stepInfo.name}`, 'info');
    printMessage(`  描述: ${stepInfo.description}`, 'info');

    if (step === 1) {
        // 创建新表
        if (await checkTableExists(connection, stepInfo.checkTable)) {
            printMessage(`  ${stepInfo.checkTable} 表已存在`, 'warning');
        } else {
            if (DRY_RUN) {
                printMessage('  [预览] 将创建新表', 'info');
            } else {
                await connection.query(sqlContent.split('-- =====================================================')[1].split('-- 3. ')[0]);
                printMessage('  新表创建成功', 'success');
            }
        }
    } else if (step === 2) {
        // 数据迁移
        const accountCount = await getTableCount(connection, 'merchant_accounts');
        if (accountCount > 0) {
            printMessage(`  merchant_accounts 已有 ${accountCount} 条记录，跳过`, 'warning');
        } else {
            if (DRY_RUN) {
                printMessage('  [预览] 将执行数据迁移', 'info');
            } else {
                const migrationPart = sqlContent.split('-- =====================================================')[2];
                const migrationSql = migrationPart.split('-- =====================================================')[0];
                await connection.query(migrationSql);
                printMessage('  数据迁移成功', 'success');
            }
        }
    } else if (step === 3) {
        // 验证
        if (DRY_RUN) {
            printMessage('  [预览] 将执行验证查询', 'info');
        } else {
            await verifyMigration(connection);
        }
    }
}

// 验证迁移结果
async function verifyMigration(connection) {
    try {
        // 检查各表数据量
        const merchantsCount = await getTableCount(connection, 'merchants');
        const accountsCount = await getTableCount(connection, 'merchant_accounts');
        const shopsCount = await getTableCount(connection, 'merchant_shops');

        console.log('\n  数据统计:');
        console.log(`    merchants 表:      ${merchantsCount} 条记录`);
        console.log(`    merchant_accounts: ${accountsCount} 条记录`);
        console.log(`    merchant_shops:    ${shopsCount} 条记录`);

        // 数据一致性检查
        if (merchantsCount === accountsCount && merchantsCount === shopsCount) {
            printMessage('  数据一致性检查: 通过 ✓', 'success');
        } else {
            printMessage('  数据一致性检查: 警告 - 记录数不一致', 'warning');
        }

        // 显示样例数据
        console.log('\n  merchant_accounts 表样例:');
        const [accounts] = await connection.query(
            'SELECT id, merchant_id, username, email, status FROM merchant_accounts ORDER BY id LIMIT 3'
        );
        accounts.forEach(row => {
            console.log(`    ID=${row.id}, 商户ID=${row.merchant_id}, 用户名=${row.username}, 邮箱=${row.email}, 状态=${row.status}`);
        });

        console.log('\n  merchant_shops 表样例:');
        const [shops] = await connection.query(
            'SELECT id, merchant_id, shop_name, contact_name, rating FROM merchant_shops ORDER BY id LIMIT 3'
        );
        shops.forEach(row => {
            console.log(`    ID=${row.id}, 商户ID=${row.merchant_id}, 店铺名=${row.shop_name}, 联系人=${row.contact_name}, 评分=${row.rating}`);
        });

    } catch (error) {
        printMessage(`  验证过程出错: ${error.message}`, 'error');
    }
}

// 主入口
runMigration().catch(error => {
    printMessage(`\n未处理的错误: ${error.message}`, 'error');
    process.exit(1);
});
