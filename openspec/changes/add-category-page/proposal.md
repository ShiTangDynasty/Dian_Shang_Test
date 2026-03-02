# Change: 添加淘宝式分类页面

## Why
当前分类页面（search.html）功能简单，用户体验不佳。需要创建一个类似淘宝的分类页面，提供左侧分类导航、右侧商品展示的经典布局，提升用户浏览和筛选商品的体验。

## What Changes
- **新增分类页面**：创建独立的分类页面（category.html），采用左右分栏布局
- **左侧分类导航**：树形结构展示所有分类和子分类，支持展开/折叠
- **右侧商品展示**：网格布局展示商品，支持筛选和排序
- **面包屑导航**：显示当前位置路径
- **子分类支持**：扩展数据结构支持子分类，如电子产品下的手机、电脑等
- **优化首页分类跳转**：更新首页分类点击跳转到新的分类页面

## Impact
- Affected specs: `user-frontend` (用户前端)
- Affected code: 
  - `User_Date/category.html` - 新建分类页面
  - `User_Date/css/style.css` - 新增分类页面样式
  - `User_Date/js/main.js` - 更新分类跳转逻辑
  - `User_Date/js/data.js` - 扩展分类数据结构
  - `User_Date/index.html` - 更新分类跳转链接





















