@echo off
echo 检查Node.js安装...

REM 检查node是否已安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Node.js未安装，请先安装Node.js
    echo 访问: https://nodejs.org/
    pause
    exit /b 1
)

REM 检查npx是否可用
npx --version >nul 2>&1
if %errorlevel% neq 0 (
    echo npx不可用，请检查Node.js安装
    pause
    exit /b 1
)

echo Node.js环境正常，开始执行add-mcp命令...
echo.

REM 执行add-mcp命令
npx add-mcp "npx -y agentation-mcp server"

echo.
echo 命令执行完成！
pause