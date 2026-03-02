## ADDED Requirements

### Requirement: Register page uses backend API with validation and user feedback
The register page in `User_Date/register.html` MUST call the backend `POST /auth/register`, validate inputs, and provide clear feedback states.

#### Scenario: Successful registration flow
- **WHEN** user fills valid username/email/password and submits
- **THEN** the page SHALL disable the submit button (loading state), call the backend API, show a success message, and redirect to login with the username prefilled.

#### Scenario: Validation or duplicate errors
- **WHEN** the backend returns validation errors or duplicate username/email
- **THEN** the page SHALL show an inline/toast error message, keep the form values, and re-enable the button.

#### Scenario: Network or server error
- **WHEN** the request fails due to network/server issues
- **THEN** the page SHALL show a retry-friendly error message and re-enable the button.

### Requirement: Login page uses backend API, stores JWT, and updates UI state
The login page in `User_Date/login.html` MUST call `POST /auth/login`, store the JWT and user info, and update UI/navigation accordingly.

#### Scenario: Successful login
- **WHEN** user submits correct credentials
- **THEN** the page SHALL disable the button during request, store `jwtToken` and user info in LocalStorage, redirect to home/profile, and display the username/avatar where applicable.

#### Scenario: Invalid credentials
- **WHEN** the backend returns authentication errors (wrong password or user not found)
- **THEN** the page SHALL show an error message and re-enable the button without clearing other fields (except password).

#### Scenario: Token presence on load
- **WHEN** the page loads and a valid token/user exists in LocalStorage
- **THEN** the page MAY auto-redirect to home/profile (or show “已登录”提示) to avoid redundant login.



















