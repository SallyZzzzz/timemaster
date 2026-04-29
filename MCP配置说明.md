# Agentation MCP 服务器配置指南

## 📋 配置说明

您提供的JSON配置是一个标准的MCP (Model Context Protocol) 服务器配置：

```json
{
  "type": "stdio",
  "name": "agentation",
  "disabled": false,
  "autoApprove": true,
  "timeout": 60,
  "command": "npx",
  "args": ["-y", "agentation-mcp", "server"]
}
```

### 🔧 配置参数解释

| 参数 | 值 | 说明 |
|------|----|----|
| `type` | `"stdio"` | 通信方式：标准输入输出 |
| `name` | `"agentation"` | 服务器名称标识符 |
| `disabled` | `false` | 是否禁用此服务器 |
| `autoApprove` | `true` | 自动批准连接请求 |
| `timeout` | `60` | 超时时间（秒） |
| `command` | `"npx"` | 执行命令 |
| `args` | `["-y", "agentation-mcp", "server"]` | 命令参数 |

## 📁 已创建的配置文件

我为您创建了以下配置文件：

1. **`agentation-mcp-config.json`** - 单独的服务器配置
2. **`mcp-config.json`** - 标准MCP配置格式
3. **`claude_desktop_config.json`** - Claude Desktop应用配置

## 🚀 使用方法

### 方法1：Claude Desktop集成

1. **找到Claude Desktop配置目录**：
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
   - **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Linux**: `~/.config/Claude/claude_desktop_config.json`

2. **复制配置内容**：
   ```bash
   # Windows
   copy claude_desktop_config.json "%APPDATA%\Claude\claude_desktop_config.json"
   
   # 或手动复制内容到Claude配置文件
   ```

3. **重启Claude Desktop**

### 方法2：直接使用MCP配置

```javascript
// 在支持MCP的应用中使用
const mcpConfig = {
  "agentation": {
    "type": "stdio",
    "command": "npx",
    "args": ["-y", "agentation-mcp", "server"],
    "timeout": 60
  }
};
```

### 方法3：命令行测试

您可以直接运行配置中的命令来测试：

```bash
npx -y agentation-mcp server
```

## 🔍 验证配置

### 检查服务器是否正常运行

```bash
# 测试命令
npx agentation-mcp doctor

# 查看服务器状态
npx -y agentation-mcp server --help
```

### 检查MCP连接

1. **启动服务器**：
   ```bash
   npx -y agentation-mcp server
   ```

2. **查看输出**：
   - 应该看到MCP服务器启动信息
   - 确认stdio通信正常

## 🛠️ 高级配置选项

### 添加环境变量

```json
{
  "type": "stdio",
  "name": "agentation",
  "command": "npx",
  "args": ["-y", "agentation-mcp", "server"],
  "env": {
    "NODE_ENV": "production",
    "DEBUG": "agentation:*",
    "AGENTATION_PORT": "4747"
  }
}
```

### 自定义参数

```json
{
  "type": "stdio", 
  "name": "agentation",
  "command": "npx",
  "args": [
    "-y", 
    "agentation-mcp", 
    "server",
    "--port", "4747",
    "--host", "localhost",
    "--debug"
  ]
}
```

## 📊 与React组件的关系

这个MCP配置与您之前的React组件配置是互补的：

- **MCP配置**: 用于Claude Desktop等应用中集成Agentation
- **React组件**: 用于Web应用中集成Agentation
- **共同点**: 都连接到同一个Agentation服务器

### 统一的端点

两种方式都可以连接到相同的端点：

```javascript
// React组件
<Agentation endpoint="http://localhost:4747" />

// MCP服务器（内部会连接到相同的服务）
npx -y agentation-mcp server
```

## 🔧 故障排除

### 常见问题

1. **命令未找到**
   ```bash
   # 解决方案：确保已安装agentation-mcp
   npm install -g agentation-mcp
   ```

2. **权限问题**
   ```bash
   # Windows: 以管理员身份运行
   # Linux/macOS: 使用sudo或调整权限
   ```

3. **超时问题**
   ```json
   {
     "timeout": 120  // 增加超时时间
   }
   ```

## 🎯 下一步

1. **测试MCP配置**：运行 `npx -y agentation-mcp server`
2. **集成到Claude Desktop**：复制配置到Claude配置文件
3. **验证连接**：在Claude中测试Agentation功能
4. **组合使用**：同时使用React组件和MCP配置

---

**配置版本**: v1.0  
**创建时间**: 2026年3月23日  
**兼容性**: Claude Desktop, MCP协议标准