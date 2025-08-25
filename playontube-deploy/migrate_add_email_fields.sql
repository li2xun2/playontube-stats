-- 数据库迁移脚本：添加邮件通知相关字段
-- 执行时间：2024年

-- 为 users 表添加通知邮箱字段
ALTER TABLE users ADD COLUMN notification_email VARCHAR(100) AFTER display_name;

-- 为 users 表添加邮件通知启用状态字段
ALTER TABLE users ADD COLUMN email_notifications_enabled BOOLEAN DEFAULT FALSE AFTER is_active;

-- 创建索引以提高查询性能
CREATE INDEX idx_users_notification_email ON users(notification_email);
CREATE INDEX idx_users_email_notifications_enabled ON users(email_notifications_enabled);

-- 更新现有用户的邮件通知设置（可选）
-- 将现有用户的邮箱设置为默认的通知邮箱
UPDATE users SET notification_email = email WHERE notification_email IS NULL AND email IS NOT NULL;

-- 显示迁移结果
SELECT 
    'Migration completed successfully' as status,
    COUNT(*) as total_users,
    COUNT(notification_email) as users_with_notification_email,
    COUNT(CASE WHEN email_notifications_enabled = 1 THEN 1 END) as users_with_notifications_enabled
FROM users;
