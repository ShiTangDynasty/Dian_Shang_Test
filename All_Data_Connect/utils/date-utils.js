// UTC+8 时区工具函数
// 用于确保日期计算使用正确的时区

// 获取 UTC+8 时区的当前日期
function getUTC8Date() {
    return new Date(Date.now() + 8 * 60 * 60 * 1000);
}

// 获取 UTC+8 时区的日期字符串 (YYYY-MM-DD)
function getUTC8DateString() {
    return getUTC8Date().toISOString().split('T')[0];
}

// 获取 UTC+8 时区的年月 (YYYY-MM)
function getUTC8YearMonth() {
    return getUTC8Date().toISOString().slice(0, 7);
}

// 获取 UTC+8 时区的年份
function getUTC8Year() {
    return getUTC8Date().getFullYear();
}

// 获取本周开始日期 (周一)
function getWeekStartDate() {
    const now = getUTC8Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // 周一作为开始
    const weekStart = new Date(now);
    weekStart.setDate(diff);
    return weekStart.toISOString().split('T')[0];
}

// 获取本月开始日期
function getMonthStartDate() {
    const now = getUTC8Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

module.exports = {
    getUTC8Date,
    getUTC8DateString,
    getUTC8YearMonth,
    getUTC8Year,
    getWeekStartDate,
    getMonthStartDate
};
