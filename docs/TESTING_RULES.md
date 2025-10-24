# Testing Security Rules

## Emulator Setup

1. Install Firebase Emulator Suite:
```bash
npm install -g firebase-tools
```

2. Start emulators:
```bash
firebase emulators:start
```

3. Configure your app to use emulators:
```javascript
// In firebase-config.js
if (location.hostname === "localhost") {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectStorageEmulator(storage, 'localhost', 9199);
}
```

## Manual Testing Scenarios

### User Authentication
- [ ] Unauthenticated users cannot access protected resources
- [ ] Invalid/expired tokens are rejected
- [ ] User document existence is properly checked

### Role-Based Access
- [ ] Admin can access all collections/operations
- [ ] Faculty can only access assigned courses
- [ ] Students can only access their own data
- [ ] Role elevation attempts are blocked

### Collection-Specific Tests

#### Users Collection
- [ ] Admin can create users
- [ ] Users can update their own data
- [ ] Users cannot modify roles
- [ ] User validation enforces required fields

#### Courses
- [ ] Only Admin can create/modify courses
- [ ] Faculty can read assigned courses
- [ ] Students can read enrolled courses
- [ ] Course validation checks all required fields

#### Assignments
- [ ] Faculty can create for their courses
- [ ] Students can submit to enrolled courses
- [ ] File size limits are enforced
- [ ] Due date validation works

#### Grades
- [ ] Faculty can grade assigned courses
- [ ] Students can only view own grades
- [ ] Grade validation enforces score ranges
- [ ] Weight/type validation works

### Storage Rules Tests

#### Course Materials
- [ ] Size limit (50MB) enforcement
- [ ] Content type validation
- [ ] Faculty upload permissions
- [ ] Student read-only access

#### Assignment Submissions
- [ ] Student submission size limits
- [ ] Allowed file types only
- [ ] Metadata validation
- [ ] Course/assignment context validation

## Automated Testing

### Test Suite Setup
```javascript
const firebase = require('@firebase/testing');
const fs = require('fs');

const projectId = "demo-" + Date.now();

const rules = fs.readFileSync("firestore.rules", "utf8");
const storageRules = fs.readFileSync("storage.rules", "utf8");

beforeAll(async () => {
  await firebase.loadFirestoreRules({
    projectId,
    rules
  });
});

afterAll(async () => {
  await Promise.all(firebase.apps().map(app => app.delete()));
});
```

### Example Test Cases
```javascript
describe('User Collection Rules', () => {
  it('allows admin to create users', async () => {
    const admin = authedApp({ uid: 'admin', role: 'Admin' });
    const result = await firebase.assertSucceeds(
      admin.collection('users').doc('user1').set({
        name: 'Test User',
        email: 'test@example.com',
        role: 'Student',
        batchId: 'batch1'
      })
    );
    expect(result).toBeTruthy();
  });

  it('prevents non-admin from creating users', async () => {
    const user = authedApp({ uid: 'user1', role: 'Student' });
    await firebase.assertFails(
      user.collection('users').doc('user2').set({
        name: 'Another User',
        email: 'another@example.com',
        role: 'Student'
      })
    );
  });
});
```

## CI/CD Integration

### GitHub Actions Workflow
```yaml
name: Security Rules Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '16'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run emulator tests
        run: npm run test:rules
      
      - name: Deploy rules (if main)
        if: github.ref == 'refs/heads/main'
        run: firebase deploy --only firestore:rules,storage
        env:
          FIREBASE_TOKEN: ${{ secrets.FIREBASE_TOKEN }}
```

### Test Scripts (package.json)
```json
{
  "scripts": {
    "test:rules": "jest --testPathPattern=tests/rules/",
    "test:rules:watch": "jest --watch --testPathPattern=tests/rules/"
  }
}
```

## Common Testing Patterns

### Write Rule Tests
```javascript
function assertWrite(rules, auth, path, data, expected) {
  return withTestSetup(rules, auth, async (db) => {
    const ref = db.doc(path);
    const error = await assertFails(ref.set(data));
    expect(error).toBe(expected);
  });
}
```

### Read Rule Tests
```javascript
function assertRead(rules, auth, path, expected) {
  return withTestSetup(rules, auth, async (db) => {
    const ref = db.doc(path);
    const error = await assertFails(ref.get());
    expect(error).toBe(expected);
  });
}
```

### Query Tests
```javascript
function assertQuery(rules, auth, path, query, expected) {
  return withTestSetup(rules, auth, async (db) => {
    const ref = db.collection(path);
    const q = query(ref);
    const error = await assertFails(q.get());
    expect(error).toBe(expected);
  });
}
```