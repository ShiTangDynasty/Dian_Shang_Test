## ADDED Requirements
### Requirement: Profile info card uses backend user data
The system SHALL render the profile info card (and related sidebar/header user displays) using user data retrieved from the backend `/auth/me` endpoint whenever a valid token exists.

#### Scenario: Fetch succeeds with valid token
- **WHEN** the user opens `profile.html` with a valid auth token
- **THEN** the frontend requests `/auth/me`
- **AND** shows username, email, user id, and created_at on the info card
- **AND** synchronizes sidebar/header user display with the same data

#### Scenario: Token missing
- **WHEN** the user opens `profile.html` without an auth token
- **THEN** the page shows a login-required prompt
- **AND** redirects the user to `login.html`

#### Scenario: Token invalid or expired
- **WHEN** `/auth/me` returns 401/403 (invalid or expired token)
- **THEN** the page warns that login has expired
- **AND** clears local auth state
- **AND** redirects the user to `login.html`

#### Scenario: Profile edited then returned
- **WHEN** the user saves changes on `profile-edit.html` and returns to `profile.html`
- **THEN** the page re-fetches `/auth/me`
- **AND** updates the info card and sidebar/header displays with the latest backend data

















