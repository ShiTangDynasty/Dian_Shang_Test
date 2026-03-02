# Admin Merchant Management Specification

## MODIFIED Requirements

### Requirement: Merchant Account Management
The system SHALL provide a dedicated interface for administrators to manage merchant account credentials separately from merchant business information.

#### Scenario: Update merchant login account
- **WHEN** an administrator updates a merchant's login username
- **THEN** the system validates uniqueness and updates only the account information

#### Scenario: Update merchant password
- **WHEN** an administrator updates a merchant's password
- **THEN** the system encrypts the password and updates only the account information

#### Scenario: Update merchant avatar
- **WHEN** an administrator uploads a merchant avatar
- **THEN** the system saves the avatar and updates only the account information

### Requirement: Merchant Business Information Management
The system SHALL provide a dedicated interface for administrators to manage merchant business information separately from account credentials.

#### Scenario: Update shop name
- **WHEN** an administrator updates a merchant's shop name
- **THEN** the system updates only the business information

#### Scenario: Update contact information
- **WHEN** an administrator updates merchant contact name, phone, or email
- **THEN** the system updates only the business information fields

#### Scenario: Update shop rating
- **WHEN** an administrator updates a merchant's shop rating
- **THEN** the system validates the rating is between 0.00 and 5.00 and updates the business information

#### Scenario: Update followers count
- **WHEN** an administrator updates a merchant's followers count
- **THEN** the system validates it's a non-negative integer and updates the business information

#### Scenario: Update shop address
- **WHEN** an administrator updates a merchant's shop address
- **THEN** the system updates only the business information

## ADDED Requirements

### Requirement: Database Schema Enhancement
The system SHALL support additional merchant fields for comprehensive management.

#### Scenario: Merchant avatar storage
- **WHEN** a merchant avatar is uploaded
- **THEN** the system stores it in the merchant_avatar field

#### Scenario: Contact information storage
- **WHEN** merchant contact information is provided
- **THEN** the system stores contact_name, contact_phone, and contact_email separately

#### Scenario: Shop metrics storage
- **WHEN** shop rating or followers count is updated
- **THEN** the system stores rating (DECIMAL(3,2)) and followers_count (INT) in the database

### Requirement: Separated API Endpoints
The system SHALL provide separate API endpoints for account and business information management.

#### Scenario: Update account via dedicated endpoint
- **WHEN** an administrator calls PUT /api/admin/merchants/:id/account
- **THEN** the system updates only account-related fields (username, password, avatar)

#### Scenario: Update business info via dedicated endpoint
- **WHEN** an administrator calls PUT /api/admin/merchants/:id/info
- **THEN** the system updates only business-related fields (shop_name, contact info, rating, followers, address)















