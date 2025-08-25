@echo off
echo 🚀 PlayOnTube 服务器代码更新工具
echo.

REM 设置变量
set SERVER_IP=117.72.214.35
set SERVER_USER=root
set SERVER_PATH=/opt/playontube-stats/playontube-deploy

echo 📤 正在上传最新代码到服务器...
scp -r playontube-deploy/* %SERVER_USER%@%SERVER_IP%:%SERVER_PATH%/

if %ERRORLEVEL% EQU 0 (
    echo ✅ 代码上传成功！
    echo.
    echo 🔄 正在重启服务器...
    ssh %SERVER_USER%@%SERVER_IP% "cd %SERVER_PATH% && chmod +x start.sh && ./start.sh restart"
    
    if %ERRORLEVEL% EQU 0 (
        echo ✅ 服务器重启成功！
        echo.
        echo 🌐 访问地址:
        echo   统计面板: http://%SERVER_IP%:3000
        echo   API健康检查: http://%SERVER_IP%:3000/api/health
        echo.
        echo 📊 执行健康检查...
        ssh %SERVER_USER%@%SERVER_IP% "cd %SERVER_PATH% && ./start.sh health"
    ) else (
        echo ❌ 服务器重启失败！
    )
) else (
    echo ❌ 代码上传失败！
)

echo.
echo 按任意键退出...
pause > nul
