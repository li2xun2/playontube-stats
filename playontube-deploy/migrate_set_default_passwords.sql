-- 数据库迁移脚本：为现有用户设置默认密码
-- 执行时间：2024年

-- 为没有密码的用户设置默认密码 123456
-- 使用 SHA256 哈希算法
UPDATE users 
SET password_hash = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92' 
WHERE password_hash IS NULL OR password_hash = '';

-- 显示迁移结果
SELECT 
    'Migration completed successfully' as status,
    COUNT(*) as total_users,
    COUNT(password_hash) as users_with_password,
    COUNT(CASE WHEN password_hash = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92' THEN 1 END) as users_with_default_password
FROM users;
