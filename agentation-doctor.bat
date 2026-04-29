@echo off
echo =================================
echo Agentation MCP Doctor 诊断工具
echo =================================
echo.

REM 检查Node.js环境
echo [1/4] 检查Node.js安装...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js未安装
    echo 请访问 https://nodejs.org/ 安装Node.js
    echo.
    pause
    exit /b 1
) else (
    echo ✅ Node.js已安装
    for /f "tokens=*" %%i in ('node --version') do echo    版本: %%i
)

echo.
echo [2/4] 检查npm环境...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm不可用
    pause
    exit /b 1
) else (
    echo ✅ npm可用
    for /f "tokens=*" %%i in ('npm --version') do echo    版本: %%i
)

echo.
echo [3/4] 检查npx环境...
npx --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npx不可用
    pause
    exit /b 1
) else (
    echo ✅ npx可用
    for /f "tokens=*" %%i in ('npx --version') do echo    版本: %%i
)

echo.
echo [4/4] 运行agentation-mcp doctor...
echo 正在执行: npx agentation-mcp doctor
echo.

REM 执行agentation-mcp doctor命令
npx agentation-mcp doctor

echo.
echo =================================
echo 诊断完成！
echo =================================
pause