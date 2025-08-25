#!/bin/bash

# PlayOnTube Nginx 配置脚本
# 使用方法: ./setup_nginx.sh

echo "🚀 开始配置 Nginx 反向代理..."

# 检查是否已安装Nginx
if ! command -v nginx &> /dev/null; then
    echo "📦 安装 Nginx..."
    apt update
    apt install -y nginx
    echo "✅ Nginx 安装完成"
else
    echo "✅ Nginx 已安装"
fi

# 备份原有配置
if [ -f /etc/nginx/sites-available/default ]; then
    cp /etc/nginx/sites-available/default /etc/nginx/sites-available/default.backup
    echo "📋 已备份原有 Nginx 配置"
fi

# 复制配置文件
cp nginx.conf /etc/nginx/sites-available/playontube
echo "📝 复制 Nginx 配置文件"

# 创建软链接
ln -sf /etc/nginx/sites-available/playontube /etc/nginx/sites-enabled/
echo "🔗 创建配置软链接"

# 删除默认配置
rm -f /etc/nginx/sites-enabled/default

# 测试配置
echo "🧪 测试 Nginx 配置..."
nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx 配置测试通过"
    
    # 重启Nginx
    systemctl restart nginx
    systemctl enable nginx
    
    echo "🔄 Nginx 服务已重启"
    echo "✅ 配置完成！"
    echo ""
    echo "🌐 访问地址:"
    echo "   - 统计面板: http://117.72.214.35"
    echo "   - API健康检查: http://117.72.214.35/api/health"
    echo ""
    echo "📋 常用命令:"
    echo "   - 查看Nginx状态: systemctl status nginx"
    echo "   - 重启Nginx: systemctl restart nginx"
    echo "   - 查看日志: tail -f /var/log/nginx/playontube_error.log"
else
    echo "❌ Nginx 配置测试失败，请检查配置文件"
    exit 1
fi
