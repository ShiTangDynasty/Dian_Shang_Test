## ADDED Requirements

### Requirement: Registration uses database with bcrypt and enforces unique username/email
The system SHALL create users via `POST /auth/register` backed by MySQL, hashing passwords with bcrypt and rejecting duplicate username or email.

#### Scenario: Successful registration
- **WHEN** client submits valid `username`, `email`, `password` (meeting length/format rules)
- **THEN** the backend SHALL hash the password with bcrypt, persist the user, and return user basics (id, username, email, createdAt) without password fields.

#### Scenario: Duplicate username or email
- **WHEN** the submitted username or email already exists
- **THEN** the backend SHALL respond with 4xx and a clear error message indicating the conflict.

#### Scenario: Invalid payload
- **WHEN** required fields are missing or format is invalid
- **THEN** the backend SHALL respond with 4xx and message describing the validation error.

### Requirement: Login uses bcrypt validation and issues JWT tokens
The system SHALL authenticate via `POST /auth/login`, validate credentials against the database using bcrypt, and issue a JWT with configured secret and expiry.

#### Scenario: Successful login
- **WHEN** client submits existing username or email with correct password
- **THEN** the backend SHALL verify with bcrypt, issue a JWT (with expiry), and return user basics plus the token.

#### Scenario: Wrong password
- **WHEN** the password does not match
- **THEN** the backend SHALL return 4xx with an authentication error message.

#### Scenario: User not found
- **WHEN** username/email does not exist
- **THEN** the backend SHALL return 4xx with an authentication error message.

### Requirement: Current user endpoint returns profile via JWT
The system SHALL expose `GET /auth/me` to return the authenticated user’s profile using the JWT in the Authorization header.

#### Scenario: Valid token
- **WHEN** client sends a valid Bearer token
- **THEN** the backend SHALL return user basics (id, username, email, createdAt) and a 200 status.

#### Scenario: Missing or invalid token
- **WHEN** the Authorization header is missing or the token is invalid/expired
- **THEN** the backend SHALL return 401 with an error message.



















