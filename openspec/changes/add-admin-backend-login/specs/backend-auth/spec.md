## ADDED Requirements

### Requirement: Admin login uses database and issues JWT tokens
The system SHALL authenticate administrators via `POST /admin/login`, validating credentials against the `admins` MySQL table and issuing a JWT on success.

#### Scenario: Successful admin login
- **WHEN** client submits an existing admin `username` or `email` with the correct `password`
- **THEN** the backend SHALL verify the password (preferably with bcrypt), issue a JWT with configured secret/expiry, and return admin basics (id, username, email, role, status, createdAt) plus the token.

#### Scenario: Admin not found
- **WHEN** the provided `username`/`email` does not match any active admin record
- **THEN** the backend SHALL return a 4xx status with an authentication error message.

#### Scenario: Wrong admin password
- **WHEN** the `password` does not match the stored admin credential
- **THEN** the backend SHALL return a 4xx status with an authentication error message.

#### Scenario: Disabled admin account
- **WHEN** the matched admin record has a non-active status (e.g., disabled/locked)
- **THEN** the backend SHALL return a 4xx or 403 status with a message indicating the account is disabled.


















