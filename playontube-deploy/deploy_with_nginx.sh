#!/bin/bash

# PlayOnTube 完整部署脚本（包含Nginx）
# 使用方法: ./deploy_with_nginx.sh

echo "🚀 PlayOnTube 完整部署开始..."

# 给脚本执行权限
chmod +x start.sh
chmod +x setup_nginx.sh

# 1. 启动Node.js服务
echo "📦 启动 Node.js 服务..."
./start.sh start

# 2. 配置Nginx
echo "🌐 配置 Nginx 反向代理..."
./setup_nginx.sh

echo ""
echo "🎉 部署完成！"
echo ""
echo "🌐 访问地址:"
echo "   - 统计面板: http://117.72.214.35"
echo "   - API健康检查: http://117.72.214.35/api/health"
echo ""
echo "📋 管理命令:"
echo "   - 重启服务: ./start.sh restart"
echo "   - 查看状态: ./start.sh status"
echo "   - 查看日志: ./start.sh logs"
echo "   - 重启Nginx: systemctl restart nginx"
echo ""
echo "🔧 油猴脚本配置:"
echo "   更新你的油猴脚本中的API地址为: http://117.72.214.35/api"
