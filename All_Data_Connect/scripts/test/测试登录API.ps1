# 测试登录 API 脚本

Write-Host "`n=== 测试登录 API ===" -ForegroundColor Cyan

# 测试数据
$testUsername = "testuser_20260106003627"
$testPassword = "123456"

$body = @{
    usernameOrEmail = $testUsername
    password = $testPassword
} | ConvertTo-Json

Write-Host "`n测试用户: $testUsername" -ForegroundColor Yellow
Write-Host "请求体: $body" -ForegroundColor Gray

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/login" `
        -Method POST `
        -Body $body `
        -ContentType "application/json" `
        -UseBasicParsing
    
    Write-Host "`n状态码: $($response.StatusCode)" -ForegroundColor Green
    $json = $response.Content | ConvertFrom-Json
    Write-Host "响应: $($response.Content | ConvertTo-Json -Depth 10)" -ForegroundColor Green
    
    if ($json.success) {
        Write-Host "`n✅ 登录成功！" -ForegroundColor Green
        Write-Host "用户ID: $($json.data.user.id)" -ForegroundColor Cyan
        Write-Host "用户名: $($json.data.user.username)" -ForegroundColor Cyan
        Write-Host "Token: $($json.data.token.Substring(0, [Math]::Min(50, $json.data.token.Length)))..." -ForegroundColor Yellow
    } else {
        Write-Host "`n❌ 登录失败: $($json.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "`n❌ 请求失败" -ForegroundColor Red
    Write-Host "错误: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        Write-Host "错误响应: $errorBody" -ForegroundColor Yellow
        
        try {
            $errorJson = $errorBody | ConvertFrom-Json
            Write-Host "错误消息: $($errorJson.message)" -ForegroundColor Yellow
            if ($errorJson.error) {
                Write-Host "详细错误: $($errorJson.error)" -ForegroundColor Yellow
            }
        } catch {
            Write-Host "无法解析错误响应" -ForegroundColor Yellow
        }
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan



















