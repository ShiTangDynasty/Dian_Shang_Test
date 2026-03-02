const mysql = require('mysql2/promise');
require('dotenv').config();

// 创建数据库连接池
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    // 禁用 prepare statement 以支持 START TRANSACTION、COMMIT、ROLLBACK 命令
    enablePrepareStmts: false,
    // 设置字符集为 utf8mb4 以支持 emoji
    charset: 'utf8mb4'
});

// 测试数据库连接
pool.getConnection()
    .then(connection => {
        console.log('数据库连接池创建成功');
        connection.release();
    })
    .catch(err => {
        console.error('数据库连接池创建失败:', err);
    });

// 执行查询的辅助函数
const query = async (sql, params) => {
    try {
        const [results] = await pool.execute(sql, params);
        return results;
    } catch (error) {
        console.error('数据库查询错误:', error);
        throw error;
    }
};

// 执行事务的辅助函数
const transaction = async (callback) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await callback(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    pool,
    query,
    transaction,
    getConnection: () => pool.getConnection()
};





















