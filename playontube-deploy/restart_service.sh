#!/bin/bash

echo "🔄 重启 PlayOnTube 统计服务..."

# 停止服务
echo "⏹️ 停止服务..."
sudo systemctl stop playontube-stats

# 等待服务完全停止
sleep 3

# 检查服务状态
if systemctl is-active --quiet playontube-stats; then
    echo "⚠️ 服务仍在运行，强制停止..."
    sudo systemctl kill playontube-stats
    sleep 2
fi

# 启动服务
echo "▶️ 启动服务..."
sudo systemctl start playontube-stats

# 等待服务启动
sleep 5

# 检查服务状态
if systemctl is-active --quiet playontube-stats; then
    echo "✅ 服务启动成功"
    echo "📊 服务状态:"
    sudo systemctl status playontube-stats --no-pager -l
else
    echo "❌ 服务启动失败"
    echo "📋 查看日志:"
    sudo journalctl -u playontube-stats -n 20 --no-pager
fi

echo "🔍 检查端口监听状态..."
netstat -tlnp | grep :3000 || echo "⚠️ 端口3000未监听"

echo "🌐 测试健康检查..."
curl -s http://localhost:3000/api/health || echo "❌ 健康检查失败"
