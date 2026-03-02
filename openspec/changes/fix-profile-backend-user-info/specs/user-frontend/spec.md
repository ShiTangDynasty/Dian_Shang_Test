## ADDED Requirements

### Requirement: Profile page displays backend user info via JWT
The profile page SHALL use the stored JWT to call `/auth/me` on load and show the backend user profile (username, email, user ID, registration time), keeping header/sidebar/profile cards consistent.

#### Scenario: Authenticated user sees backend profile
- **WHEN** the user is logged in with a valid token and opens `profile.html`
- **THEN** the page SHALL call `/auth/me`, update header, sidebar, and profile card with username/email/id/created time from the response, and show a filled state instead of placeholders.

#### Scenario: Token missing or expired
- **WHEN** the token is missing or invalid
- **THEN** the page SHALL clear stored auth state, show a toast/warning, and redirect to `login.html`.

#### Scenario: Not logged in
- **WHEN** no user session/token exists and `profile.html` is opened directly
- **THEN** the page SHALL prompt the user to log in and navigate to `login.html`.

















