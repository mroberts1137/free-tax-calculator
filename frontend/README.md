# Tax Calculator Application

A comprehensive MERN stack application for calculating US income tax returns with secure user authentication and form filling capabilities.

## Features

- **Secure Authentication**: JWT-based authentication with bcrypt password hashing
- **Personal Information Management**: Store and encrypt sensitive user data (SSN)
- **Tax Return Management**: Create and manage multiple tax returns
- **W-2 Data Entry**: Manual entry of W-2 information with field validation
- **Additional Income Sources**: Track interest, dividends, business income, rentals, capital gains, unemployment
- **Deduction Handling**: Support for both standard and itemized deductions
- **Tax Credit Calculation**: Child tax credit, earned income credit, and other credits
- **Accurate Tax Calculations**: Progressive tax brackets for all filing statuses (2020-2024)
- **IRS Rate Integration**: Infrastructure to fetch current rates from IRS Publication 1040

## Tech Stack

### Backend

- **Runtime**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (JWT) with bcryptjs
- **Validation**: express-validator
- **Security**: Helmet, CORS, Rate limiting (rate-limiter-flexible)
- **Encryption**: AES-256-GCM for sensitive data (SSN)

### Frontend

- **Framework**: React 18 with TypeScript
- **Routing**: React Router v6
- **Styling**: TailwindCSS
- **State Management**: React Context API
- **HTTP Client**: Axios

## Project Structure

tax-calculator-app/
├── backend/
│ ├── src/
│ │ ├── index.js # Application entry point
│ │ ├── models/ # Mongoose models
│ │ │ ├── User.js # User model with encryption
│ │ │ └── TaxReturn.js # Tax return schema
│ │ ├── routes/ # API routes
│ │ │ ├── auth.js # Authentication endpoints
│ │ │ ├── user.js # User management endpoints
│ │ │ └── tax.js # Tax return CRUD and calculations
│ │ ├── middleware/ # Express middleware
│ │ │ ├── auth.js # JWT authentication
│ │ │ ├── errorHandler.js # Global error handling
│ │ │ └── rateLimiter.js # Request rate limiting
│ │ └── utils/ # Utility functions
│ │ ├── encryption.js # AES encryption/decryption
│ │ ├── irsFetcher.js # IRS rate fetching with caching
│ │ └── taxCalculator.js # Progressive tax calculation engine
│ └── .env # Environment variables
│
└── frontend/
├── src/
│ ├── App.tsx # Main application with routing
│ ├── index.tsx # React entry point
│ ├── contexts/ # React contexts
│ │ └── AuthContext.tsx # Authentication state management
│ ├── pages/ # Page components
│ │ ├── LoginPage.tsx
│ │ ├── RegisterPage.tsx
│ │ ├── DashboardPage.tsx
│ │ ├── TaxFormPage.tsx
│ │ └── ProfilePage.tsx
│ ├── components/ # Reusable UI components
│ │ └── ui/
│ │ └── Button.tsx
│ └── assets/ # Static assets
├── tailwind.config.js # TailwindCSS configuration
└── tsconfig.json # TypeScript configuration

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tax-calculator-app
   Set up the backend
   ```

```bash
cd backend
npm install
cp .env.example .env
```

# Edit .env with your configuration

Set up the frontend

```bash
cd ../frontend
npm install
```

Configuration
Backend Environment Variables
Create a .env file in the backend directory with:

```
MONGODB_URI=mongodb://localhost:27017/taxcalc
JWT_SECRET=your-secret-key-min-32-chars
JWT_EXPIRES_IN=24h
FRONTEND_URL=http://localhost:3000
PORT=5000
ENCRYPTION_KEY=your-encryption-key-for-ssn
```

⚠️ Security Warning:

Change all secret keys in production
Use a strong, randomly generated JWT_SECRET (minimum 32 characters)
The ENCRYPTION_KEY should be a strong, random string
Never commit .env files to version control
Frontend Environment Variables
Create a .env file in the frontend directory:

REACT_APP_API_URL=http://localhost:5000/api
Running the Application
Start MongoDB (if not running as a service):

```bash
mongod
```

Start the backend server:

```bash
cd backend
npm run dev # Development mode with nodemon

# or

npm start # Production mode
```

Start the frontend development server:

```bash
cd frontend
npm start
```

Access the application:

Frontend: http://localhost:3000
Backend API: http://localhost:5000/api
API Endpoints
Authentication (/api/auth)
POST /register - Register new user

Body: { firstName, lastName, email, password }
Returns: { token, user }
POST /login - Login user

Body: { email, password }
Returns: { token, user }
User Management (/api/user)
GET /me - Get current user (requires auth)
PUT /personal-info - Update personal information (requires auth)
DELETE /account - Delete user account (requires auth)
Tax Returns (/api/tax)
POST / - Create new tax return (requires auth)
GET / - Get all tax returns for user (requires auth)
GET /:id - Get specific tax return (requires auth)
PUT /:id - Update tax return (requires auth)
POST /:id/calculate - Calculate tax for return (requires auth)
Tax Calculation Details
Supported Filing Statuses
Single
Married Filing Jointly
Married Filing Separately
Head of Household
Qualifying Widow(er)
Supported Income Sources
W-2 Wages
Interest Income
Dividend Income
Business Income
Rental Income
Capital Gains (short and long-term)
Unemployment Income
Other Income
Deduction Types
Standard Deduction: Automatically calculated based on filing status and year
Itemized Deductions:
Medical & Dental Expenses
State & Local Taxes (SALT)
Property Taxes
Mortgage Interest
Charitable Donations
Other Itemized Deductions
Tax Credits
Child Tax Credit
Earned Income Credit (EIC)
Other Credits
Tax Rate Brackets
The calculator uses progressive tax brackets that vary by:

Filing status (5 categories)
Tax year (2020-2024 supported)
Example 2024 Single Filer brackets:

10% on income up to $11,600
12% on income from $11,601 to $47,150
22% on income from $47,151 to $100,525
24% on income from $100,526 to $191,950
32% on income from $191,951 to $243,725
35% on income from $243,726 to $609,350
37% on income over $609,350
Security Considerations
Password Security

Minimum 8 characters with uppercase, lowercase, number, and special character
Salted and hashed with bcryptjs (12 rounds)
Never stored in plaintext
Data Encryption

SSN encrypted using AES-256-GCM at rest
Encryption key stored securely in environment variables
Authentication tag prevents tampering
API Security

All protected routes require valid JWT
Tokens expire after 24 hours
Rate limiting prevents brute force attacks (100 requests/60 seconds)
CORS configured for specific origins only
Helmet headers for additional protection
Input Validation

All user inputs validated server-side with express-validator
Sanitized to prevent XSS and injection attacks
Strict type checking for numeric fields
Error Handling

Generic error messages to prevent information leakage
Stack traces only in development environment
Centralized error handling middleware
IRS Integration
The application includes infrastructure to fetch current tax rates directly from IRS Publication 1040:

Fetching: HTTPS requests to www.irs.gov/publications/p1040
Parsing: HTML parsing with fallback support
Caching: Rates cached in memory to reduce API calls
Validation: Clear warnings when using fallback values
⚠️ Important: The actual HTML structure of IRS pages can change. The current implementation:

Logs detailed information about found content
Falls back to verified hardcoded values
Provides clear warnings about using non-verified data
Supports years 2020-2024
For production use, you should:

Regularly verify rates against official IRS sources
Update hardcoded values annually
Test parsing logic whenever IRS updates their pages
PDF Generation
The application is designed to output a filled 1040 form as a PDF. Future implementations should:

Use a PDF generation library (e.g., PDFKit, puppeteer, or react-pdf)
Map calculated values to specific 1040 form fields
Handle optional fields (leave blank if not provided)
Ensure ADA compliance for accessibility
Support both portrait and landscape orientations as needed by the form
Testing
bash

# Run backend tests

cd backend
npm test

# Run frontend tests

cd frontend
npm test

# Run linting

npm run lint
Deployment Considerations
Database

Use MongoDB Atlas or managed MongoDB service
Enable authentication and network restrictions
Regular backups with point-in-time recovery
Backend

Deploy to container platform (Docker, Kubernetes)
Use PM2 or similar for process management
Configure proper logging (Winston, Morgan)
Set up monitoring (Prometheus, Grafana)
Frontend

Build optimized production bundle (npm run build)
Deploy to CDN (Cloudflare, AWS S3 + CloudFront)
Enable caching headers
Configure service workers for offline support
Security

Use HTTPS with valid certificates
Implement Content Security Policy (CSP)
Regular dependency updates and security audits
Consider Web Application Firewall (WAF)
Changelog
Version 1.0.0 (Initial Release)
Complete MERN stack implementation
Secure user authentication with encryption
Tax return management with CRUD operations
Comprehensive tax calculation engine
Multi-year support (2020-2024)
IRS integration infrastructure
Responsive frontend with TailwindCSS
License
This project is licensed under the MIT License. See the LICENSE file for details.

Acknowledgments
Tax rate information sourced from IRS Publication 1040
Security best practices from OWASP guidelines
UI components inspired by Tailwind UI patterns
