#!/bin/bash

# Ubuntu服务器部署脚本 - PlayOnTube 统计服务器
echo "🚀 开始部署 PlayOnTube 统计服务器到 Ubuntu..."

# 更新系统
echo "📦 更新系统包..."
sudo apt update && sudo apt upgrade -y

# 安装Node.js和npm
echo "📦 安装 Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# 安装PM2
echo "📦 安装 PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
fi

# 创建应用目录
echo "📁 创建应用目录..."
sudo mkdir -p /opt/playontube-stats
sudo chown $USER:$USER /opt/playontube-stats

# 创建日志目录
mkdir -p /opt/playontube-stats/logs

# 安装依赖
echo "📦 安装项目依赖..."
cd /opt/playontube-stats
npm install --production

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

# 配置防火墙（如果需要）
echo "🔥 配置防火墙..."
sudo ufw allow 3000/tcp
sudo ufw --force enable

echo "✅ 部署完成！"
echo "📊 查看状态: pm2 status"
echo "📋 查看日志: pm2 logs playontube-stats-server"
echo "🔄 重启应用: pm2 restart playontube-stats-server"
echo "🌐 访问地址: http://117.72.214.35:3000"
