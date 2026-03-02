# Change: Cleanup Edit User Page Interface

## Why
The edit user page has become cluttered with redundant help text and information, making it difficult to use. Additionally, the password field defaults to visible state which is a security concern, and there's no password confirmation field to prevent typos. The back button also needs visual improvement.

## What Changes
- **MODIFIED**: Simplify form interface by removing redundant help text below fields (keep only tooltips)
- **MODIFIED**: Change password field to default to hidden state (type="password")
- **ADDED**: Add password confirmation field for better data integrity
- **MODIFIED**: Improve back button styling and visual appeal

## Impact
- Affected specs: `user-management` (edit user page)
- Affected code: 
  - `Admin_GL/edit-user.html` (form structure, password fields, back button)
  - `Admin_GL/css/style.css` (back button styling)
  - `Admin_GL/js/admin.js` (password confirmation validation)

















