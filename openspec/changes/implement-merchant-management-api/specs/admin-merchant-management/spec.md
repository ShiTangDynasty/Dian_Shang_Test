# Admin Merchant Management Specification

## ADDED Requirements

### Requirement: Merchant List Retrieval
The system SHALL provide an API endpoint for administrators to retrieve a paginated list of merchants with optional search and filter capabilities.

#### Scenario: Retrieve merchant list with pagination
- **WHEN** an administrator requests the merchant list with page and limit parameters
- **THEN** the system returns a paginated list of merchants with total count

#### Scenario: Search merchants by name or contact
- **WHEN** an administrator searches for merchants using a keyword
- **THEN** the system returns merchants matching the keyword in name or contact fields

#### Scenario: Filter merchants by status
- **WHEN** an administrator filters merchants by status (active, inactive, banned)
- **THEN** the system returns only merchants with the specified status

### Requirement: Merchant Detail Retrieval
The system SHALL provide an API endpoint for administrators to retrieve detailed information about a specific merchant.

#### Scenario: Retrieve merchant by ID
- **WHEN** an administrator requests merchant details with a valid merchant ID
- **THEN** the system returns the complete merchant information

#### Scenario: Merchant not found
- **WHEN** an administrator requests merchant details with an invalid ID
- **THEN** the system returns a 404 error with an appropriate message

### Requirement: Merchant Creation
The system SHALL provide an API endpoint for administrators to create new merchants with validation and password encryption.

#### Scenario: Create merchant with valid data
- **WHEN** an administrator provides valid merchant data (name, contact, phone, email, username, password)
- **THEN** the system creates the merchant, encrypts the password, and returns the created merchant data

#### Scenario: Create merchant with duplicate username
- **WHEN** an administrator attempts to create a merchant with an existing username
- **THEN** the system returns a 409 error indicating the username is already taken

#### Scenario: Create merchant with invalid email
- **WHEN** an administrator attempts to create a merchant with an invalid email format
- **THEN** the system returns a 400 error with validation message

### Requirement: Merchant Update
The system SHALL provide an API endpoint for administrators to update existing merchant information.

#### Scenario: Update merchant information
- **WHEN** an administrator updates merchant information with valid data
- **THEN** the system updates the merchant and returns the updated data

#### Scenario: Update merchant password
- **WHEN** an administrator updates merchant password
- **THEN** the system encrypts the new password before storing

#### Scenario: Update merchant with duplicate username
- **WHEN** an administrator attempts to update a merchant with a username that belongs to another merchant
- **THEN** the system returns a 409 error

### Requirement: Merchant Deletion
The system SHALL provide an API endpoint for administrators to delete merchants.

#### Scenario: Delete merchant
- **WHEN** an administrator deletes a merchant with a valid ID
- **THEN** the system removes the merchant from the database

#### Scenario: Delete non-existent merchant
- **WHEN** an administrator attempts to delete a merchant with an invalid ID
- **THEN** the system returns a 404 error

### Requirement: Merchant Username Uniqueness Check
The system SHALL provide an API endpoint to check if a merchant username is available.

#### Scenario: Check available username
- **WHEN** an administrator checks an available username
- **THEN** the system returns that the username is available

#### Scenario: Check taken username
- **WHEN** an administrator checks a username that is already taken
- **THEN** the system returns that the username is not available

#### Scenario: Check username excluding current merchant
- **WHEN** an administrator checks a username during merchant update, excluding the current merchant ID
- **THEN** the system correctly determines availability excluding the current merchant















