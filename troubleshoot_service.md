# 🔧 服务故障排除指南

## 1. 查看详细错误信息

```bash
# 查看服务状态
systemctl status jdog_service.service

# 查看详细日志
journalctl -xeu jdog_service.service

# 查看最近的日志
journalctl -u jdog_service.service -n 50
```

## 2. 常见问题及解决方案

### 问题1: 端口被占用
```bash
# 检查端口占用
netstat -tulpn | grep :3000
lsof -i :3000

# 杀死占用端口的进程
sudo kill -9 <PID>
```

### 问题2: 权限问题
```bash
# 检查文件权限
ls -la /opt/playontube-stats/

# 修复权限
sudo chown -R root:root /opt/playontube-stats/
sudo chmod +x /opt/playontube-stats/deploy_ubuntu.sh
```

### 问题3: Node.js未安装
```bash
# 检查Node.js版本
node --version
npm --version

# 如果未安装，安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 问题4: 依赖项缺失
```bash
# 进入项目目录
cd /opt/playontube-stats/

# 安装依赖
npm install

# 检查依赖
npm list
```

### 问题5: 数据库连接失败
```bash
# 检查MySQL服务状态
sudo systemctl status mysql

# 检查数据库连接
mysql -h 117.72.214.35 -P 13306 -u root -p123456 -e "SELECT 1;"
```

## 3. 手动启动测试

```bash
# 直接启动Node.js应用测试
cd /opt/playontube-stats/
node server.js

# 如果成功，按Ctrl+C停止，然后使用PM2
pm2 start ecosystem.config.js --env production
```

## 4. 重新配置服务

如果systemd服务有问题，可以重新配置：

```bash
# 停止服务
sudo systemctl stop jdog_service.service

# 重新加载配置
sudo systemctl daemon-reload

# 启动服务
sudo systemctl start jdog_service.service

# 检查状态
sudo systemctl status jdog_service.service
```

## 5. 使用PM2替代systemd

如果systemd服务持续有问题，建议使用PM2：

```bash
# 安装PM2
sudo npm install -g pm2

# 启动应用
cd /opt/playontube-stats/
pm2 start ecosystem.config.js --env production

# 保存PM2配置
pm2 save

# 设置开机自启
pm2 startup
```

## 6. 检查防火墙

```bash
# 检查防火墙状态
sudo ufw status

# 开放端口
sudo ufw allow 3000/tcp

# 重新加载防火墙
sudo ufw reload
```

## 7. 完整重置流程

如果以上都不行，可以完全重置：

```bash
# 1. 停止所有相关服务
sudo systemctl stop jdog_service.service
pm2 stop all
pm2 delete all

# 2. 清理并重新安装
cd /opt/playontube-stats/
rm -rf node_modules package-lock.json
npm install

# 3. 重新启动
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```
