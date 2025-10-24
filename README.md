# Next-Generation Education Portal

## Overview
A comprehensive education management system built with Firebase and vanilla JavaScript, providing separate portals for administrators, faculty, and students. The system enables efficient management of academic operations, attendance tracking, grade management, and communication between stakeholders.

## Technology Stack
- Frontend: Vanilla JavaScript, HTML5, CSS3
- Backend: Firebase Cloud Functions (Node.js)
- Database: Cloud Firestore
- Storage: Firebase Cloud Storage
- Authentication: Firebase Authentication

## Project Structure
```
education-management-system/
├── frontend/              # Client-side code
│   ├── public/           # Static assets and HTML
│   ├── src/             # JavaScript modules
│   └── package.json     # Frontend dependencies
├── functions/            # Firebase Cloud Functions
│   ├── src/            # Functions source code
│   └── package.json    # Functions dependencies
└── docs/                # Project documentation
```

## Setup Instructions

### Prerequisites
1. Node.js (v18 or higher)
2. npm (v7 or higher)
3. Firebase CLI (`npm install -g firebase-tools`)

### Initial Setup
1. Clone the repository
2. Install root dependencies: `npm install`
3. Install frontend dependencies: `cd frontend && npm install`
4. Install functions dependencies: `cd functions && npm install`
5. Copy `.env.example` to `.env` and fill in Firebase configuration
6. Log in to Firebase CLI: `firebase login`
7. Initialize project: `firebase init`

### Development
1. Start local development server and emulators:
   ```bash
   npm run start
   ```
2. Access the application at http://localhost:5000

### Deployment
1. Build the project:
   ```bash
   npm run build
   ```
2. Deploy to Firebase:
   ```bash
   npm run deploy
   ```

## Contributing
Please read the DEVELOPMENT.md in the docs directory for our development workflow and coding standards.

## Documentation
- `docs/SETUP.md` - Detailed setup guide
- `docs/ARCHITECTURE.md` - System architecture and design
- `docs/DEVELOPMENT.md` - Development workflow and standards

## License
This project is private and confidential. All rights reserved.