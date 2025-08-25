-- 修复 user_is_logged_in 字段中的错误数据
-- 将所有非布尔值转换为正确的布尔值

-- 首先查看当前的数据情况
SELECT DISTINCT user_is_logged_in, COUNT(*) as count 
FROM stats 
GROUP BY user_is_logged_in;

-- 修复错误的数据
-- 将字符串 'dadadad' 和其他非布尔值转换为 FALSE
UPDATE stats 
SET user_is_logged_in = 0 
WHERE user_is_logged_in NOT IN (0, 1) OR user_is_logged_in IS NULL;

-- 确保所有值都是正确的布尔值
UPDATE stats 
SET user_is_logged_in = CASE 
    WHEN user_is_logged_in = 1 THEN 1 
    ELSE 0 
END;

-- 验证修复结果
SELECT DISTINCT user_is_logged_in, COUNT(*) as count 
FROM stats 
GROUP BY user_is_logged_in;
