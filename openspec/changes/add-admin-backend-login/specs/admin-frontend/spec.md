## ADDED Requirements

### Requirement: Admin login page calls backend API and stores JWT
The admin login page (`Admin_GL/login.html`) SHALL authenticate administrators by calling the backend API and persist the returned JWT token and admin profile in browser storage.

#### Scenario: Successful admin login from UI
- **WHEN** an admin enters a valid username/email and password on `Admin_GL/login.html` and clicks “登录”
- **THEN** the frontend SHALL call `POST /api/admin/login` via a shared API helper, and on success store the returned token (e.g., `adminAuthToken`) and admin profile (e.g., `currentAdmin`) in `localStorage`, then navigate to the admin dashboard.

#### Scenario: Invalid credentials on UI
- **WHEN** the backend responds to `POST /api/admin/login` with a 4xx error for wrong credentials or unknown admin
- **THEN** the login page SHALL display a clear inline error message near the form without navigating away, and SHALL NOT persist any token.

#### Scenario: Network/backend failure on admin login
- **WHEN** the backend is unreachable or returns a 5xx error
- **THEN** the login page SHALL show a user-friendly error (e.g., “登录失败，请稍后重试或检查服务是否已启动”), SHALL NOT persist any token, and SHALL allow the admin to retry.


















