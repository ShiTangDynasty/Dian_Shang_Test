## 1. Implementation
- [ ] 1.1 Review current profile data flow (token retrieval, `/auth/me` call, UI binding for sidebar/topbar/info card)
- [ ] 1.2 Fix profile data fetch to always call backend when token exists; add clear handling for missing/expired/invalid token
- [ ] 1.3 Synchronize fetched user data across info card, sidebar avatar/text, and any header user display
- [ ] 1.4 Add user-facing messaging for degraded states (e.g., token invalid) and redirect to login

## 2. Testing
- [ ] 2.1 Logged-in user sees username/email/id/created_at on profile info card (backend data)
- [ ] 2.2 Missing token leads to prompt and redirect to login
- [ ] 2.3 Expired/invalid token shows warning, clears session, and redirects to login
- [ ] 2.4 After editing profile and returning, info card refreshes with updated backend data

## 3. Documentation
- [ ] 3.1 Update relevant docs (e.g., `User_Date/API连接说明.md` or quickstart notes) to mention profile depends on `/auth/me` and requires a valid token

















