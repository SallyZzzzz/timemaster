@echo off
echo ==============================================
echo Node.js 自动下载安装脚本
echo ==============================================
echo.

echo 正在检查系统架构...
if "%PROCESSOR_ARCHITECTURE%"=="AMD64" (
    set ARCH=x64
) else if "%PROCESSOR_ARCHITECTURE%"=="x86" (
    set ARCH=x86
) else (
    set ARCH=x64
)

echo 检测到架构: %ARCH%
echo.

echo 准备下载Node.js LTS版本...
set NODE_VERSION=v20.11.0
set DOWNLOAD_URL=https://nodejs.org/dist/%NODE_VERSION%/node-%NODE_VERSION%-%ARCH%.msi
set FILENAME=node-%NODE_VERSION%-%ARCH%.msi

echo 下载地址: %DOWNLOAD_URL%
echo 保存文件: %FILENAME%
echo.

REM 使用PowerShell下载文件
echo 开始下载...
powershell -Command "& {[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%DOWNLOAD_URL%' -OutFile '%FILENAME%'}"

if exist "%FILENAME%" (
    echo ✅ 下载完成！
    echo.
    echo 正在启动安装程序...
    echo 请按照安装向导完成安装
    echo.
    
    REM 启动安装程序
    start "" "%FILENAME%"
    
    echo 安装完成后：
    echo 1. 重启命令行窗口
    echo 2. 运行: npx agentation-mcp doctor
    echo 3. 或双击运行: agentation-doctor.bat
    echo.
    
) else (
    echo ❌ 下载失败！
    echo 请手动访问 https://nodejs.org/ 下载安装
    echo.
)

echo ==============================================
pause