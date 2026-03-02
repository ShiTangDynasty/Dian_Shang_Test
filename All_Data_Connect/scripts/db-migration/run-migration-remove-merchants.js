/**
 * 执行数据库迁移脚本
 * 功能：删除 merchants 表并重建外键约束
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// 数据库配置
const config = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one',
    multipleStatements: true,
    waitForConnections: true
};

async function runMigration() {
    let connection;

    try {
        console.log('🔌 连接数据库...');
        connection = await mysql.createConnection(config);
        console.log('✅ 数据库连接成功\n');

        // 读取 SQL 文件（兼容重组后的目录）
        const sqlFileCandidates = [
            path.join(__dirname, '../../migrations/remove_merchants_table_executable.sql'),
            path.join(__dirname, '../../sql/manual-fixes/remove_merchants_table_executable.sql')
        ];
        const sqlFilePath = sqlFileCandidates.find(p => fs.existsSync(p));

        if (!sqlFilePath) {
            throw new Error('未找到 remove_merchants_table_executable.sql，请先恢复该迁移文件');
        }

        const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

        console.log('📦 执行迁移脚本...\n');

        // 按行处理 SQL
        const lines = sqlContent.split('\n');
        let inMultiStatement = false;
        let currentStatement = '';

        for (const line of lines) {
            const trimmedLine = line.trim();

            // 跳过纯注释行
            if (trimmedLine.startsWith('--') && !trimmedLine.includes('SELECT')) {
                if (trimmedLine.includes('=== 步骤') || trimmedLine.includes('===')) {
                    console.log('\n' + line);
                }
                continue;
            }

            // 跳过空行
            if (trimmedLine === '') {
                continue;
            }

            currentStatement += line + '\n';

            // 检测语句结束
            if (line.trim().endsWith(';')) {
                const statement = currentStatement.trim();

                // 跳过状态输出语句
                if (statement.includes("SELECT '===") ||
                    statement.includes("SELECT 'orphan_count") ||
                    statement.includes("SELECT '数据一致性检查'") ||
                    statement.includes("SELECT '请执行")) {
                    console.log(statement.replace(/^SELECT\s+'/g, '').replace(/'\s+AS.+$/g, ''));
                    currentStatement = '';
                    continue;
                }

                // 执行实际的数据操作语句
                try {
                    await connection.query(statement);
                    // 如果是 SELECT 语句且有结果，输出结果
                    if (statement.startsWith('SELECT') && statement.includes('COUNT')) {
                        const [rows] = await connection.query(statement);
                        rows.forEach(row => {
                            const values = Object.values(row);
                            console.log('  ', values.join(' | '));
                        });
                    } else if (!statement.startsWith('SELECT')) {
                        // 输出非 SELECT 语句的执行确认
                        const action = statement.split(' ')[1] + ' ' + statement.split(' ')[2];
                        if (statement.includes('ALTER') || statement.includes('DROP') || statement.includes('SET')) {
                            // 静默执行
                        }
                    }
                } catch (e) {
                    // 检查是否是已存在的约束错误
                    if (e.code === 'ER_DUP_ENTRY' ||
                        e.message.includes('already exists') ||
                        e.message.includes('Duplicate')) {
                        // 静默忽略
                    } else if (e.message.includes("Can't DROP")) {
                        // 静默忽略 DROP 错误（可能已不存在）
                    } else if (e.message.includes('Unknown constraint')) {
                        // 静默忽略未知约束错误
                    } else if (e.message.includes('already exist')) {
                        // 静默忽略
                    } else {
                        console.log(`⚠️  注意: ${e.message.substring(0, 60)}...`);
                    }
                }

                currentStatement = '';
            }
        }

        console.log('\n✅ 迁移执行完成！');
        console.log('\n📋 后续步骤:');
        console.log('   1. 验证 orphan_count 为 0');
        console.log('   2. 测试 API 端点');
        console.log('   3. 验证前端页面');

    } catch (error) {
        console.error('\n❌ 迁移失败:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n🔌 数据库连接已关闭');
        }
    }
}

// 执行迁移
runMigration();
