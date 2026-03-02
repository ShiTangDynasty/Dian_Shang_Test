# Admin Merchant Management Specification

## MODIFIED Requirements

### Requirement: Merchant Management Dropdown
The system SHALL provide a dropdown menu in the merchant list page for selecting between account management and business information management.

#### Scenario: Select account management from dropdown
- **WHEN** an administrator clicks the management dropdown for a merchant
- **AND** selects "账户信息" (Account Information)
- **THEN** the system navigates to the merchant account management page (merchant-account.html?id={merchantId})

#### Scenario: Select business information from dropdown
- **WHEN** an administrator clicks the management dropdown for a merchant
- **AND** selects "店铺信息" (Shop Information)
- **THEN** the system navigates to the merchant business information management page (merchant-info.html?id={merchantId})

#### Scenario: Dropdown display
- **WHEN** the merchant list is displayed
- **THEN** each merchant row SHALL have a dropdown button in the actions column
- **AND** the dropdown SHALL display "管理" (Manage) or similar text as the button label
- **AND** clicking the dropdown SHALL show two options: "账户信息" and "店铺信息"

## ADDED Requirements

### Requirement: Dropdown Styling
The dropdown SHALL be styled consistently with the existing action buttons and SHALL be responsive on mobile devices.

#### Scenario: Desktop dropdown display
- **WHEN** viewing the merchant list on desktop
- **THEN** the dropdown SHALL be clearly visible and easy to use
- **AND** the dropdown SHALL match the visual style of other action buttons

#### Scenario: Mobile dropdown display
- **WHEN** viewing the merchant list on mobile
- **THEN** the dropdown SHALL be touch-friendly
- **AND** the dropdown SHALL not overflow or cause layout issues















