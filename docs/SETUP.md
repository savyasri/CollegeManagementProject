# Setting Up the Education Management System

## Prerequisites

1. Node.js (v18 or higher)
   - Download and install from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

2. npm (v7 or higher)
   - Included with Node.js
   - Verify installation: `npm --version`

3. Firebase CLI
   ```bash
   npm install -g firebase-tools
   firebase --version
   ```

## Initial Setup

1. Clone the Repository
   ```bash
   git clone <repository-url>
   cd education-management-system
   ```

2. Firebase Project Setup
   a. Go to [Firebase Console](https://console.firebase.google.com)
   b. Create a new project or select existing
   c. Enable required services:
      - Authentication
      - Firestore
      - Storage
      - Functions
   d. Copy project configuration:
      - Click gear icon ⚙️ next to "Project Overview"
      - Select "Project settings"
      - Scroll to "Your apps" section
      - Click web icon (</>)
      - Register app and copy config

3. Environment Configuration
   ```bash
   cp .env.example .env
   # Edit .env with your Firebase config values
   ```

4. Install Dependencies
   ```bash
   # Install root dependencies
   npm install

   # Install frontend dependencies
   cd frontend
   npm install

   # Install functions dependencies
   cd ../functions
   npm install
   ```

5. Firebase Project Initialization
   ```bash
   firebase login
   firebase init
   ```
   Select:
   - Hosting
   - Functions
   - Firestore
   - Storage
   - Emulators

## Development Environment

1. Start Local Development
   ```bash
   # Start everything
   npm run start

   # Or start individual components
   npm run start:frontend    # Frontend only
   npm run start:emulators   # Firebase emulators
   ```

2. Available Emulators
   - Authentication: http://localhost:9099
   - Functions: http://localhost:5001
   - Firestore: http://localhost:8080
   - Hosting: http://localhost:5000
   - Storage: http://localhost:9199

3. Testing
   ```bash
   # Run frontend tests
   cd frontend
   npm test

   # Run functions tests
   cd functions
   npm test
   ```

## Deployment

1. Build the Project
   ```bash
   npm run build
   ```

2. Deploy to Firebase
   ```bash
   # Deploy everything
   npm run deploy

   # Deploy specific services
   npm run deploy:hosting
   npm run deploy:functions
   ```

## Troubleshooting

### Common Issues

1. **Firebase CLI Not Found**
   ```bash
   npm install -g firebase-tools
   ```

2. **Node Version Mismatch**
   ```bash
   nvm install 18
   nvm use 18
   ```

3. **Emulator Connection Issues**
   - Check if ports are available
   - Kill existing processes:
     ```bash
     npx kill-port 5000 5001 8080 9099 9199
     ```

4. **Deployment Failures**
   - Verify Firebase project ID in .firebaserc
   - Check Firebase CLI authentication:
     ```bash
     firebase logout
     firebase login
     ```

### Getting Help

1. Check error messages in:
   - Browser console
   - Terminal output
   - Firebase Function logs

2. Review documentation:
   - Project docs in /docs
   - [Firebase Documentation](https://firebase.google.com/docs)

3. Common Commands
   ```bash
   # View Firebase logs
   firebase functions:log

   # Check Firebase status
   firebase status

   # List Firebase projects
   firebase projects:list
   ```

## Security Best Practices

1. Never commit .env files
2. Regularly update dependencies
3. Use Firebase Security Rules
4. Enable Firebase App Check
5. Implement proper role-based access control