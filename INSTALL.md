# 快速安装指南

## 第一步：准备插件文件
确保你有以下文件：
- `manifest.json` - 插件配置文件
- `code.js` - 主要逻辑代码 
- `ui.html` - 用户界面
- `README.md` - 说明文档

## 第二步：在Figma中安装插件

### 方式一：通过Figma Desktop（推荐）

1. **打开Figma Desktop应用**

2. **进入开发者模式**
   - 点击右上角头像 → `Settings`
   - 在左侧菜单选择 `Plugins`
   - 开启 `Enable plugin development`

3. **导入插件**
   - 回到Figma主界面
   - 点击菜单 `Plugins` → `Development` → `Import plugin from manifest...`
   - 选择插件文件夹中的 `manifest.json` 文件
   - 点击 `Open`

4. **确认安装**
   - 插件会出现在 `Plugins` → `Development` 下
   - 插件名称为 "Chinese to English Translator"

### 方式二：通过Figma Web（替代方案）

1. **打开Figma网页版** (figma.com)

2. **访问插件开发页面**
   - 进入任意设计文件
   - 按 `Ctrl+Alt+P` (Windows) 或 `Cmd+Option+P` (Mac)
   - 选择 `Development` → `Import plugin from manifest...`

3. **上传文件**
   - 选择 `manifest.json` 文件
   - 其他文件会自动关联加载

## 第三步：测试插件

1. **创建测试内容**
   - 在Figma中创建一个新的Frame
   - 添加一些包含中文的文本层，比如：
     - "首页"
     - "用户登录"  
     - "设置中心"
     - "帮助文档"

2. **运行插件**
   - 选中包含中文文本的Frame
   - 点击 `Plugins` → `Development` → `Chinese to English Translator`
   - 或者右键选择 → `Plugins` → `Chinese to English Translator`

3. **执行翻译**
   - 在弹出的插件界面中点击"开始翻译"
   - 等待翻译完成
   - 检查文本是否已替换为英文

## 第四步：验证结果

翻译成功后，你应该看到：
- "首页" → "Home"
- "用户登录" → "User Login"  
- "设置中心" → "Settings Center"
- "帮助文档" → "Help Documentation"

## 故障排除

### 问题1：找不到manifest.json
**解决方案**：确保所有插件文件都在同一个文件夹中

### 问题2：插件无法加载
**解决方案**：
- 检查Figma Desktop版本（建议最新版）
- 确认开启了插件开发模式
- 重启Figma应用

### 问题3：翻译失败
**解决方案**：
- 检查网络连接
- 确认选中了包含中文文本的元素
- 查看浏览器控制台的错误信息

### 问题4：没有网络访问权限
**解决方案**：
- 在 `manifest.json` 中已配置了网络访问权限
- 如果仍有问题，请检查防火墙设置

## 卸载插件

如需移除插件：
1. 进入 `Plugins` → `Development`
2. 找到 "Chinese to English Translator"
3. 点击删除或移除

## 更新插件

修改代码后：
1. 在Figma中右键点击插件
2. 选择 "Reload plugin"
3. 或重新导入 `manifest.json` 文件

---

🎉 **安装完成！** 现在你可以开始使用Figma中英文翻译插件了。

如有问题，请参考完整的 `README.md` 文档或提交Issue反馈。