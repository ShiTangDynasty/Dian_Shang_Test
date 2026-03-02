# API 测试脚本 (PowerShell)
# 用于测试后端 API 接口

$baseURL = "http://localhost:3000/api"

function Test-API {
    param(
        [string]$Name,
        [string]$Method,
        [string]$URL,
        [object]$Body = $null,
        [hashtable]$Headers = @{}
    )

    Write-Host "`n$('=' * 60)"
    Write-Host "测试: $Name" -ForegroundColor Cyan
    Write-Host "$Method $URL"

    try {
        $requestHeaders = @{
            'Content-Type' = 'application/json'
        }
        
        foreach ($key in $Headers.Keys) {
            $requestHeaders[$key] = $Headers[$key]
        }

        $params = @{
            Uri = $URL
            Method = $Method
            Headers = $requestHeaders
            UseBasicParsing = $true
        }

        if ($Body) {
            $params.Body = ($Body | ConvertTo-Json -Depth 10)
            Write-Host "请求体: $($params.Body)"
        }

        $response = Invoke-WebRequest @params -ErrorAction Stop
        $data = $response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10

        Write-Host "状态码: $($response.StatusCode)" -ForegroundColor Green
        Write-Host "响应: $data"

        if ($response.StatusCode -eq 200) {
            $jsonData = $response.Content | ConvertFrom-Json
            if ($jsonData.success) {
                Write-Host "✅ $Name - 成功" -ForegroundColor Green
                return @{ success = $true; data = $jsonData }
            } else {
                Write-Host "❌ $Name - 失败" -ForegroundColor Red
                return @{ success = $false; data = $jsonData }
            }
        } else {
            Write-Host "❌ $Name - 失败 (状态码: $($response.StatusCode))" -ForegroundColor Red
            return @{ success = $false; statusCode = $response.StatusCode }
        }
    } catch {
        Write-Host "❌ 错误: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "错误响应: $responseBody" -ForegroundColor Yellow
        }
        return @{ success = $false; error = $_.Exception.Message }
    }
}

Write-Host "🚀 开始测试后端 API 接口...`n" -ForegroundColor Yellow

# 1. 测试健康检查
Test-API -Name "健康检查" -Method "GET" -URL "http://localhost:3000/health"

# 2. 测试获取分类列表
$categoriesResult = Test-API -Name "获取分类列表" -Method "GET" -URL "$baseURL/categories"

# 3. 测试获取商品列表
$productsResult = Test-API -Name "获取商品列表" -Method "GET" -URL "$baseURL/products?page=1`&limit=5"

# 4. 测试用户注册
$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$registerResult = Test-API -Name "用户注册" -Method "POST" -URL "$baseURL/auth/register" -Body @{
    username = "testuser_$timestamp"
    email = "test_$timestamp@example.com"
    password = "123456"
}

$token = $null
if ($registerResult.success -and $registerResult.data.data) {
    # 5. 测试用户登录
    $loginResult = Test-API -Name "用户登录" -Method "POST" -URL "$baseURL/auth/login" -Body @{
        usernameOrEmail = $registerResult.data.data.username
        password = "123456"
    }

    if ($loginResult.success -and $loginResult.data.data.token) {
        $token = $loginResult.data.data.token

        # 6. 测试获取当前用户信息
        Test-API -Name "获取当前用户信息" -Method "GET" -URL "$baseURL/auth/me" -Headers @{
            Authorization = "Bearer $token"
        }

        # 7. 测试更新用户信息
        Test-API -Name "更新用户信息" -Method "PUT" -URL "$baseURL/users/profile" -Body @{
            phone = "13800138000"
        } -Headers @{
            Authorization = "Bearer $token"
        }
    }
}

Write-Host "`n$('=' * 60)"
Write-Host "✨ 测试完成！" -ForegroundColor Green

