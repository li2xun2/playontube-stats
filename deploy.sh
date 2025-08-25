#!/bin/bash

# 部署脚本 - PlayOnTube 统计服务器
echo "🚀 开始部署 PlayOnTube 统计服务器..."

# 创建日志目录
mkdir -p logs

# 安装依赖
echo "📦 安装依赖..."
npm install --production

# 检查PM2是否安装
if ! command -v pm2 &> /dev/null; then
    echo "📦 安装PM2..."
    npm install -g pm2
fi

# 停止现有进程
echo "🛑 停止现有进程..."
pm2 stop playontube-stats-server 2>/dev/null || true
pm2 delete playontube-stats-server 2>/dev/null || true

# 启动应用
echo "▶️ 启动应用..."
pm2 start ecosystem.config.js --env production

# 保存PM2配置
pm2 save

# 设置开机自启
pm2 startup

echo "✅ 部署完成！"
echo "📊 查看状态: pm2 status"
echo "📋 查看日志: pm2 logs playontube-stats-server"
echo "🔄 重启应用: pm2 restart playontube-stats-server"
