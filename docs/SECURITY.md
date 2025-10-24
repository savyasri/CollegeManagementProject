# Security Documentation

## Role-Based Access Control (RBAC)

The system implements a three-tier role-based access control system:
- **Admin**: Full system access and management capabilities
- **Faculty**: Course-specific access and management
- **Student**: Limited access to own data and course materials

### Helper Functions

#### User Authentication
- `isAuthenticated()`: Checks if user is logged in
- `userExists()`: Verifies user document exists
- `getUserData()`: Safely retrieves user data with guards
- `getUserRole()`: Gets user's role with safety checks

#### Role Checks
- `isAdmin()`: Verifies admin role
- `isFaculty()`: Verifies faculty role
- `isStudent()`: Verifies student role
- `isFacultyForCourse()`: Checks if faculty is assigned to course

## Firestore Rules

### Collection Access Control

#### Users Collection
- Read: Any authenticated user
- Create: Admin only with validation
- Update: Admin or self with validation
- Delete: Admin only

```javascript
function validateUserData() {
  let data = request.resource.data;
  return data.role is string 
    && isValidRole(data.role)
    && data.email is string
    && data.name is string
    && (data.role == 'Student' ? data.batchId is string : true)
    && (data.role == 'Faculty' ? data.courseIds is list : true);
}
```

#### Courses Collection
- Read: Any authenticated user
- Write: Admin only with validation
- Delete: Admin only

#### Announcements Collection
- Read: Any authenticated user
- Write: Admin only with validation
- Delete: Admin only

#### Attendance Records Collection
- Read: Admin, course faculty, or self
- Write: Admin or course faculty with validation
- Delete: Admin only

#### Grades Collection
- Read: Admin, course faculty, or self
- Write: Admin or course faculty with validation
- Delete: Admin only

#### Assignments Collection
- Read: Any authenticated user
- Write: Admin or course faculty with validation
- Delete: Admin or course faculty
- Submissions: Student can create/update own, faculty can read

#### Queries Collection
- Read: Admin, involved faculty, or self
- Write: Student (create), Admin/faculty/self (update) with validation
- Delete: Admin only

#### Grievances Collection
- Read: Admin only
- Create: Students (own) with validation
- Update: Admin with validation
- Delete: Admin only

## Storage Rules

### Path-Based Access Control

#### Course Materials
- Read: Any authenticated user
- Write: Admin or course faculty
- Size: 50MB max
- Types: PDF, Office docs, images

#### Assignment Resources
- Read: Any authenticated user
- Write: Admin or course faculty
- Size: 50MB max
- Types: PDF, Office docs, images, archives

#### Assignment Submissions
- Read: Admin, course faculty, or submitting student
- Write: Submitting student only
- Size: 25MB max
- Types: PDF, Office docs, archives, images

#### Profile Pictures
- Read: Any authenticated user
- Write: Admin or self
- Size: 5MB max
- Types: JPEG, PNG, GIF

### File Validation
All file uploads require:
- Size validation
- Content type validation
- Metadata (uploadedBy, uploadedAt)
- Additional context where needed (e.g., assignmentId)