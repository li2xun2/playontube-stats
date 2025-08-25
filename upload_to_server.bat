@echo off
echo 🚀 上传 PlayOnTube 部署文件到服务器...
echo.

REM 上传整个部署文件夹到服务器
scp -r playontube-deploy/* root@117.72.214.35:/opt/playontube-stats/

echo.
echo ✅ 文件上传完成！
echo 📋 接下来请连接到服务器并运行部署脚本
echo.
echo 连接命令: ssh root@117.72.214.35
echo 部署命令: cd /opt/playontube-stats && chmod +x deploy_ubuntu.sh && ./deploy_ubuntu.sh
