-- 清理未登录用户的脏数据
-- 删除所有未登录用户的统计记录

-- 首先查看当前的数据分布
SELECT 
    user_is_logged_in,
    COUNT(*) as record_count,
    COUNT(DISTINCT user_username) as unique_users
FROM stats 
GROUP BY user_is_logged_in;

-- 查看未登录用户的数据详情
SELECT 
    user_username,
    user_email,
    user_is_logged_in,
    COUNT(*) as record_count,
    MIN(created_at) as first_record,
    MAX(created_at) as last_record
FROM stats 
WHERE user_is_logged_in = 0 OR user_is_logged_in IS NULL
GROUP BY user_username, user_email, user_is_logged_in
ORDER BY record_count DESC;

-- 删除未登录用户的所有统计记录
DELETE FROM stats 
WHERE user_is_logged_in = 0 
   OR user_is_logged_in IS NULL 
   OR user_is_logged_in = 'false'
   OR user_is_logged_in = 'dadadad'  -- 清理之前发现的错误数据
   OR (user_username IS NULL AND user_email IS NULL);

-- 验证清理结果
SELECT 
    user_is_logged_in,
    COUNT(*) as record_count,
    COUNT(DISTINCT user_username) as unique_users
FROM stats 
GROUP BY user_is_logged_in;

-- 显示清理后的数据统计
SELECT 
    'Total Records' as metric,
    COUNT(*) as value
FROM stats
UNION ALL
SELECT 
    'Logged In Users' as metric,
    COUNT(DISTINCT user_username) as value
FROM stats
WHERE user_is_logged_in = 1;
