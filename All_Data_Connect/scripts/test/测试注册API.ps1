# 测试注册 API 脚本

Write-Host "`n=== 测试注册 API ===" -ForegroundColor Cyan

# 生成唯一的时间戳
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$testUsername = "newuser_$timestamp"
$testEmail = "newuser_$timestamp@example.com"
$testPassword = "123456"

$body = @{
    username = $testUsername
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

Write-Host "`n测试用户信息:" -ForegroundColor Yellow
Write-Host "  用户名: $testUsername" -ForegroundColor Cyan
Write-Host "  邮箱: $testEmail" -ForegroundColor Cyan
Write-Host "  密码: $testPassword" -ForegroundColor Cyan
Write-Host "`n请求体: $body" -ForegroundColor Gray

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/register" `
        -Method POST `
        -Body $body `
        -ContentType "application/json" `
        -UseBasicParsing
    
    Write-Host "`n状态码: $($response.StatusCode)" -ForegroundColor Green
    $json = $response.Content | ConvertFrom-Json
    Write-Host "响应: $($response.Content | ConvertTo-Json -Depth 10)" -ForegroundColor Green
    
    if ($json.success) {
        Write-Host "`n✅ 注册成功！" -ForegroundColor Green
        Write-Host "用户ID: $($json.data.id)" -ForegroundColor Cyan
        Write-Host "用户名: $($json.data.username)" -ForegroundColor Cyan
        Write-Host "邮箱: $($json.data.email)" -ForegroundColor Cyan
        
        Write-Host "`n现在可以使用以下信息登录:" -ForegroundColor Yellow
        Write-Host "  用户名/邮箱: $testUsername" -ForegroundColor White
        Write-Host "  密码: $testPassword" -ForegroundColor White
    } else {
        Write-Host "`n❌ 注册失败: $($json.message)" -ForegroundColor Red
    }
} catch {
    Write-Host "`n❌ 请求失败" -ForegroundColor Red
    Write-Host "错误: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "HTTP 状态码: $statusCode" -ForegroundColor Yellow
        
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



















