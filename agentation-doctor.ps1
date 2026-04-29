# Agentation MCP Doctor 诊断工具 (PowerShell版本)

Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Agentation MCP Doctor 诊断工具" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# 检查Node.js
Write-Host "[1/4] 检查Node.js安装..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Node.js已安装" -ForegroundColor Green
        Write-Host "    版本: $nodeVersion" -ForegroundColor Gray
    } else {
        throw "Node.js not found"
    }
} catch {
    Write-Host "❌ Node.js未安装" -ForegroundColor Red
    Write-Host "请访问 https://nodejs.org/ 安装Node.js" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "按Enter键退出"
    exit 1
}

Write-Host ""

# 检查npm
Write-Host "[2/4] 检查npm环境..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ npm可用" -ForegroundColor Green
        Write-Host "    版本: $npmVersion" -ForegroundColor Gray
    } else {
        throw "npm not found"
    }
} catch {
    Write-Host "❌ npm不可用" -ForegroundColor Red
    Read-Host "按Enter键退出"
    exit 1
}

Write-Host ""

# 检查npx
Write-Host "[3/4] 检查npx环境..." -ForegroundColor Yellow
try {
    $npxVersion = npx --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ npx可用" -ForegroundColor Green
        Write-Host "    版本: $npxVersion" -ForegroundColor Gray
    } else {
        throw "npx not found"
    }
} catch {
    Write-Host "❌ npx不可用" -ForegroundColor Red
    Read-Host "按Enter键退出"
    exit 1
}

Write-Host ""

# 运行agentation-mcp doctor
Write-Host "[4/4] 运行agentation-mcp doctor..." -ForegroundColor Yellow
Write-Host "正在执行: npx agentation-mcp doctor" -ForegroundColor Gray
Write-Host ""

try {
    & npx agentation-mcp doctor
    if ($LASTEXITCODE -ne 0) {
        Write-Host "命令执行时出现错误，退出码: $LASTEXITCODE" -ForegroundColor Red
    }
} catch {
    Write-Host "执行命令时发生异常: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "诊断完成！" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan

Read-Host "按Enter键退出"