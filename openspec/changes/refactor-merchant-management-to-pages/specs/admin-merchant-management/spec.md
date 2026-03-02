# Admin Merchant Management Specification

## MODIFIED Requirements

### Requirement: Merchant Creation Interface
The system SHALL provide a dedicated page for administrators to create new merchants, replacing the previous modal-based interface.

#### Scenario: Navigate to add merchant page
- **WHEN** an administrator clicks the "Add Merchant" button on the merchant list page
- **THEN** the system navigates to a dedicated add merchant page (add-merchant.html)

#### Scenario: Create merchant on dedicated page
- **WHEN** an administrator fills out the merchant form on the add merchant page and submits
- **THEN** the system creates the merchant and redirects to the merchant list page

### Requirement: Merchant Update Interface
The system SHALL provide a dedicated page for administrators to update existing merchant information, replacing the previous modal-based interface.

#### Scenario: Navigate to edit merchant page
- **WHEN** an administrator clicks the "Edit" button for a merchant on the merchant list page
- **THEN** the system navigates to a dedicated edit merchant page (edit-merchant.html) with the merchant ID as a URL parameter

#### Scenario: Load merchant data on edit page
- **WHEN** an administrator navigates to the edit merchant page with a valid merchant ID
- **THEN** the system loads and displays the merchant's current information in the form

#### Scenario: Update merchant on dedicated page
- **WHEN** an administrator modifies merchant information and submits the form
- **THEN** the system updates the merchant and redirects to the merchant list page

#### Scenario: Invalid merchant ID on edit page
- **WHEN** an administrator navigates to the edit merchant page with an invalid or missing merchant ID
- **THEN** the system displays an error message and redirects to the merchant list page















