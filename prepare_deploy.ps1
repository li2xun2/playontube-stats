# 准备部署文件脚本
Write-Host "🚀 准备 PlayOnTube 部署文件..." -ForegroundColor Green

# 创建部署目录
$deployDir = "playontube-deploy"
if (Test-Path $deployDir) {
    Remove-Item $deployDir -Recurse -Force
}
New-Item -ItemType Directory -Path $deployDir | Out-Null

# 复制必要文件
$files = @(
    "server.js",
    "package.json", 
    "package-lock.json",
    "ecosystem.config.js",
    "deploy_ubuntu.sh",
    "nginx.conf",
    "playontube-stats.service",
    "DEPLOYMENT.md",
    ".gitignore"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Copy-Item $file $deployDir
        Write-Host "✅ 已复制: $file" -ForegroundColor Green
    } else {
        Write-Host "❌ 文件不存在: $file" -ForegroundColor Red
    }
}

# 创建日志目录
New-Item -ItemType Directory -Path "$deployDir/logs" | Out-Null

Write-Host "🎉 部署文件准备完成！" -ForegroundColor Green
Write-Host "📁 部署文件夹: $deployDir" -ForegroundColor Yellow
Write-Host "📋 文件列表:" -ForegroundColor Yellow
Get-ChildItem $deployDir | ForEach-Object { 
    Write-Host "  - $($_.Name)" -ForegroundColor Cyan 
}
