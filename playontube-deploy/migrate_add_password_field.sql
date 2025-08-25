-- 数据库迁移脚本：添加密码字段
-- 执行时间：2024年

-- 为 users 表添加密码哈希字段
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) AFTER notification_email;

-- 创建索引以提高查询性能
CREATE INDEX idx_users_password_hash ON users(password_hash);

-- 显示迁移结果
SELECT 
    'Migration completed successfully' as status,
    COUNT(*) as total_users,
    COUNT(password_hash) as users_with_password
FROM users;
