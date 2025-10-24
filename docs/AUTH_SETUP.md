# Authentication System Setup

## Overview

This document describes the authentication and user management system implemented in the New Generation Management System. The system uses Firebase Authentication for identity management, Firestore for user profiles and role-based access control (RBAC), and Cloud Functions for secure user management operations.

## Architecture

### Components
1. **Firebase Authentication**: Handles user identity and session management
2. **Firestore**: Stores user profiles and role information
3. **Cloud Functions**: Manages user operations (create, update, delete)
4. **Client SDK**: Provides authentication UI and state management

### User Roles
- **Admin**: Full system access and user management
- **Faculty**: Course management and grading
- **Student**: Course access and assignment submission

## User Schema

### Firestore Collection: `users/{uid}`

```javascript
{
  uid: string,          // Firebase Auth UID
  email: string,        // User's email address
  name: string,         // User's full name
  role: string,         // 'Admin' | 'Faculty' | 'Student'
  batchId?: string,     // Required for Students
  courseIds?: string[], // Required for Faculty
  createdAt: timestamp,
  createdBy: string,    // UID of creating admin
  updatedAt?: timestamp,
  updatedBy?: string,
  deleted?: boolean,    // Soft delete flag
  deletedAt?: timestamp
}
```

## Initial Setup

### 1. Create First Admin User

Since the system requires an admin to create other users, the first admin must be created manually:

1. **Create Auth User**:
   ```bash
   # Using Firebase CLI
   firebase auth:create-user --email admin@example.com
   ```

2. **Create Admin Profile**:
   ```javascript
   // Using Firebase Console > Firestore
   Collection: users
   Document ID: <auth-uid>
   {
     uid: "<auth-uid>",
     email: "admin@example.com",
     name: "System Admin",
     role: "Admin",
     createdAt: Timestamp.now(),
     createdBy: "<auth-uid>"
   }
   ```

### 2. Configure Authentication Settings

In Firebase Console:
1. Enable Email/Password authentication
2. Configure password requirements
3. Set up email templates (verification, password reset)
4. Configure session duration

## User Management

### Creating Users (Admin Only)

**Via Admin Portal**:
1. Login as Admin
2. Navigate to User Management
3. Click "Create User"
4. Fill required fields:
   - Email
   - Password
   - Name
   - Role
   - Batch ID (for Students)
   - Course IDs (for Faculty)

**Via Cloud Function**:
```javascript
const createUser = firebase.functions().httpsCallable('createUser');
await createUser({
  email: "user@example.com",
  password: "temppass123",
  name: "User Name",
  role: "Student",
  batchId: "batch123"
});
```

### Updating Users

**Allowed Operations**:
- Admin can update any user
- Users can update own profile (except role)
- Faculty/Students cannot modify role-specific fields

**Fields Updatable by Users**:
- name
- email
- password (via reset)

**Admin-Only Fields**:
- role
- batchId
- courseIds

### Deleting Users

- Soft delete by default
- Only accessible to Admins
- Updates 'deleted' flag and timestamp
- User remains in Auth but can't login

## Authentication Flow

### Login Process
1. User enters credentials
2. Firebase Auth validates
3. Fetch Firestore profile
4. Validate role and fields
5. Redirect to appropriate portal

### Session Management
- Automatic token refresh
- Configurable session duration
- Persistent state across reloads
- Force logout on role change

## Security Rules

### Firestore Rules

```javascript
match /users/{userId} {
  allow read: if isAuthenticated();
  allow create: if isAdmin();
  allow update: if isAdmin() || request.auth.uid == userId;
  allow delete: if isAdmin();
}
```

### Role Validation
```javascript
function isAdmin() {
  return userExists() && getUserRole() == 'Admin';
}

function isFaculty() {
  return userExists() && getUserRole() == 'Faculty';
}

function isStudent() {
  return userExists() && getUserRole() == 'Student';
}
```

## Error Handling

### Common Scenarios

1. **Missing User Profile**:
   ```javascript
   if (!userDoc.exists) {
     await signOut(auth);
     throw new Error('Account not configured');
   }
   ```

2. **Invalid Role**:
   ```javascript
   if (!['Admin', 'Faculty', 'Student'].includes(role)) {
     throw new Error('Invalid role');
   }
   ```

3. **Missing Required Fields**:
   ```javascript
   if (role === 'Student' && !batchId) {
     throw new Error('Student requires batch ID');
   }
   ```

## Testing

### Unit Tests

```javascript
describe('User Authentication', () => {
  test('Admin can create users', async () => {
    const admin = authedApp({ uid: 'admin1', role: 'Admin' });
    await assertSucceeds(
      admin.functions().httpsCallable('createUser')({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        role: 'Student',
        batchId: 'batch1'
      })
    );
  });
});
```

### Security Rule Tests

```javascript
describe('User Collection Rules', () => {
  test('Users can read own profile', async () => {
    const alice = authedApp({ uid: 'alice' });
    await assertSucceeds(
      alice.firestore().collection('users').doc('alice').get()
    );
  });
});
```

## Troubleshooting

### Common Issues

1. **Login Fails but Auth Succeeds**
   - Check user document exists
   - Verify required fields
   - Check role matches portal

2. **Permission Denied**
   - Verify user role
   - Check document ownership
   - Review security rules

3. **User Creation Fails**
   - Verify admin privileges
   - Check required fields
   - Review function logs

## Performance Considerations

1. **Profile Caching**
   ```javascript
   // Cache user profile with TTL
   const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
   let userProfileCache = null;
   ```

2. **Batch Operations**
   ```javascript
   // Use batched writes for related operations
   const batch = db.batch();
   batch.set(userRef, userData);
   batch.set(auditRef, auditData);
   await batch.commit();
   ```

3. **Security Rule Optimization**
   ```javascript
   // Cache common gets
   let userData = getUserData();
   return userData.role == 'Admin' && 
          courseId in userData.courseIds;
   ```

## Maintenance

### Regular Tasks

1. **Audit User Base**
   - Review inactive accounts
   - Check role assignments
   - Verify required fields

2. **Security Updates**
   - Update Firebase SDK
   - Review security rules
   - Check auth settings

3. **Performance Monitoring**
   - Review function logs
   - Check auth metrics
   - Monitor rule performance