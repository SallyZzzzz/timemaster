@echo off
echo ========================================
echo   TimeBlocks Android APK 构建工具
echo ========================================
echo.

REM 检查 Node.js
echo [1/6] 检查 Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误: 未找到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)
echo ✅ Node.js 已安装

REM 检查 npm
echo [2/6] 检查 NPM...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误: NPM 未找到
    pause
    exit /b 1
)
echo ✅ NPM 已安装

REM 安装依赖
echo [3/6] 检查并安装依赖...
if not exist "node_modules" (
    echo 正在安装 NPM 依赖...
    npm install
)
echo ✅ 依赖检查完成

REM 构建 React 应用
echo [4/6] 构建 React 应用...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ 错误: React 构建失败
    pause
    exit /b 1
)
echo ✅ React 应用构建完成

REM 同步到 Capacitor
echo [5/6] 同步到 Capacitor...
npx cap sync
if %errorlevel% neq 0 (
    echo ❌ 错误: Capacitor 同步失败
    pause
    exit /b 1
)
echo ✅ Capacitor 同步完成

REM 检查 Android 环境
echo [6/6] 检查 Android 构建环境...
if exist "android\gradlew.bat" (
    echo 正在尝试构建 APK...
    cd android
    
    REM 尝试构建 Debug APK
    echo 构建 Debug APK...
    call gradlew.bat assembleDebug
    
    if exist "app\build\outputs\apk\debug\app-debug.apk" (
        echo.
        echo ========================================
        echo 🎉 APK 构建成功！
        echo ========================================
        echo APK 文件位置:
        echo %cd%\app\build\outputs\apk\debug\app-debug.apk
        echo.
        echo 您可以将此 APK 文件传输到 Android 设备上安装
        echo.
        
        REM 询问是否打开文件夹
        set /p choice="是否打开APK文件夹？(Y/N): "
        if /i "%choice%"=="Y" (
            explorer.exe "app\build\outputs\apk\debug"
        )
    ) else (
        echo ❌ APK 文件未生成，构建可能失败
    )
    
    cd ..
) else (
    echo.
    echo ========================================
    echo 📋 需要完成 Android 环境设置
    echo ========================================
    echo 请按照以下步骤完成设置：
    echo.
    echo 1. 安装 Android Studio
    echo 2. 运行以下命令打开项目:
    echo    npm run build:android
    echo 3. 在 Android Studio 中构建 APK
    echo.
    echo 详细说明请参阅: ANDROID_BUILD_GUIDE.md
)

echo.
pause