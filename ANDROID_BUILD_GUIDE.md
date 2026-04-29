# TimeBlocks Android APK 构建指南

## 🚀 项目已配置完成

您的 TimeBlocks 应用已经成功配置为可以构建 Android APK！

## 📋 前提条件

要构建APK，您需要安装以下软件：

### 1. Java Development Kit (JDK)
- 下载并安装 **JDK 11 或更高版本**
- 推荐使用 OpenJDK: https://adoptium.net/
- 设置 JAVA_HOME 环境变量

### 2. Android Studio
- 下载并安装 **Android Studio**: https://developer.android.com/studio
- 启动 Android Studio 并完成初始设置
- 安装 Android SDK (API level 30+)

### 3. Gradle
- Android Studio 会自动安装 Gradle
- 确保可以在命令行使用 `./gradlew`

## 🔨 构建步骤

### 方法一：使用 Android Studio（推荐）

1. **打开项目**
   ```bash
   npm run build:android
   ```
   这会打开 Android Studio 并加载项目

2. **等待同步完成**
   - Android Studio 会自动下载依赖
   - 等待 "Sync finished" 消息

3. **构建 APK**
   - 在菜单中选择 `Build` > `Build Bundle(s) / APK(s)` > `Build APK(s)`
   - 等待构建完成
   - APK 文件位置: `android/app/build/outputs/apk/debug/app-debug.apk`

### 方法二：命令行构建

```bash
# 1. 构建 React 应用
npm run build

# 2. 同步到 Android 项目
npx cap sync

# 3. 进入 Android 目录
cd android

# 4. 构建 Debug APK
./gradlew assembleDebug

# 5. 或构建 Release APK (需要签名配置)
./gradlew assembleRelease
```

## 📱 安装 APK

### 开发版本 (Debug APK)
```bash
# 使用 ADB 安装到连接的设备
adb install android/app/build/outputs/apk/debug/app-debug.apk

# 或者直接将 APK 文件传输到手机安装
```

### 生产版本 (Release APK)
- 需要先配置应用签名
- 参考下方的"应用签名"部分

## 🔑 应用签名（生产环境）

### 1. 生成密钥库
```bash
keytool -genkey -v -keystore timeblocks-release-key.keystore -alias timeblocks -keyalg RSA -keysize 2048 -validity 10000
```

### 2. 配置签名
在 `android/app/build.gradle` 中添加：
```gradle
android {
    signingConfigs {
        release {
            keyAlias 'timeblocks'
            keyPassword 'your_password'
            storeFile file('../timeblocks-release-key.keystore')
            storePassword 'your_password'
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

### 3. 构建 Release APK
```bash
cd android
./gradlew assembleRelease
```

## 📂 文件位置

构建完成后，APK 文件位于：
- **Debug APK**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK**: `android/app/build/outputs/apk/release/app-release.apk`

## 🎨 应用图标

我已经为您创建了应用图标生成器：
1. 在浏览器中打开 `icon-generator.html`
2. 点击"下载图标"保存图标文件
3. 将图标文件复制到 `android/app/src/main/res/mipmap-*` 目录

## 🛠 自定义配置

### 应用信息
编辑 `android/app/src/main/res/values/strings.xml`:
```xml
<string name="app_name">TimeBlocks</string>
<string name="title_activity_main">TimeBlocks</string>
<string name="package_name">com.timeblocks.app</string>
<string name="custom_url_scheme">com.timeblocks.app</string>
```

### 权限配置
在 `android/app/src/main/AndroidManifest.xml` 中添加需要的权限：
```xml
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
```

## 🚀 快速开始

如果您已经安装了必要软件，运行以下命令即可开始构建：

```bash
# 构建并打开 Android Studio
npm run build:android

# 或者命令行构建
npm run build
npx cap sync
cd android
./gradlew assembleDebug
```

## 🔍 故障排除

### 常见问题：

1. **JAVA_HOME 未设置**
   - 确保设置了 JAVA_HOME 环境变量指向 JDK 安装目录

2. **Android SDK 未找到**
   - 打开 Android Studio，在 SDK Manager 中下载 Android SDK

3. **Gradle 构建失败**
   - 尝试清理项目: `./gradlew clean`
   - 检查网络连接，Gradle 需要下载依赖

4. **APK 安装失败**
   - 确保手机启用了"未知来源"安装
   - 检查应用是否已存在，需要先卸载

## 📞 技术支持

如果遇到问题：
1. 检查 Android Studio 的构建日志
2. 确保所有依赖都已正确安装
3. 验证 Android SDK 版本兼容性

---

**恭喜！** 🎉 您的 TimeBlocks 应用现在可以编译为 Android APK 了！