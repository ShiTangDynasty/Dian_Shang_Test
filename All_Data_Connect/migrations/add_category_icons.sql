-- 迁移：为分类表添加默认图标
-- 如果现有分类没有图标，设置默认值

-- 为没有图标的分类设置默认图标
UPDATE categories
SET icon = '📦'
WHERE icon IS NULL OR icon = '';

-- 如果需要更精细的设置，可以根据分类名称设置不同图标
-- UPDATE categories
-- SET icon = CASE
--     WHEN name LIKE '%电%' THEN '💻'
--     WHEN name LIKE '%服%' THEN '👕'
--     WHEN name LIKE '%食%' THEN '🍔'
--     WHEN name LIKE '%书%' THEN '📚'
--     WHEN name LIKE '%化%' THEN '💄'
--     ELSE '📦'
-- END
-- WHERE icon IS NULL OR icon = '';
