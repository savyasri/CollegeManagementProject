// user-management.js - User management Cloud Functions
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { validateEmail, validateRole, validateRequired } = require('../utils/validators');
const { AuthenticationError, AuthorizationError, ValidationError, NotFoundError, handleError } = require('../utils/errors');

exports.createUser = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('Not authenticated');
        }

        // Verify admin role
        const callerDoc = await admin.firestore().collection('users').doc(context.auth.uid).get();
        if (!callerDoc.exists || callerDoc.data().role !== 'Admin') {
            throw new AuthorizationError('Requires admin privileges');
        }

        // Validate input
        const { email, password, name, role } = data;
        validateRequired({ email, password, name, role });
        validateEmail(email);
        validateRole(role);

        // Validate role-specific fields
        if (role === 'Student' && !data.batchId) {
            throw new ValidationError('Student requires batchId');
        }
        if (role === 'Faculty' && (!data.courseIds || !Array.isArray(data.courseIds))) {
            throw new ValidationError('Faculty requires courseIds array');
        }

        // Create auth user
        const userRecord = await admin.auth().createUser({
            email,
            password,
            displayName: name
        });

        // Prepare user document
        const userData = {
            uid: userRecord.uid,
            email,
            name,
            role,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            createdBy: context.auth.uid
        };

        // Add role-specific fields
        if (role === 'Student') {
            userData.batchId = data.batchId;
        } else if (role === 'Faculty') {
            userData.courseIds = data.courseIds;
        }

        // Create user document
        await admin.firestore().collection('users').doc(userRecord.uid).set(userData);

        return {
            success: true,
            userId: userRecord.uid,
            email: userRecord.email
        };
    } catch (error) {
        return handleError(error);
    }
});

exports.updateUser = functions.https.onCall(async (data, context) => {
    try {
        if (!context.auth) {
            throw new AuthenticationError('Not authenticated');
        }

        const callerDoc = await admin.firestore().collection('users').doc(context.auth.uid).get();
        if (!callerDoc.exists || callerDoc.data().role !== 'Admin') {
            throw new AuthorizationError('Requires admin privileges');
        }

        const { userId, ...updates } = data;
        validateRequired({ userId });

        // Fetch existing user
        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new NotFoundError('User not found');
        }

        const userData = userDoc.data();
        const updateData = {
            ...updates,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedBy: context.auth.uid
        };

        // Validate role-specific fields
        if (updates.role === 'Student' && !updates.batchId && !userData.batchId) {
            throw new ValidationError('Student requires batchId');
        }
        if (updates.role === 'Faculty' && !updates.courseIds && !userData.courseIds) {
            throw new ValidationError('Faculty requires courseIds');
        }

        // Update auth user if email/name changed
        if (updates.email || updates.name) {
            await admin.auth().updateUser(userId, {
                email: updates.email,
                displayName: updates.name
            });
        }

        // Update Firestore document
        await admin.firestore().collection('users').doc(userId).update(updateData);

        return {
            success: true,
            user: {
                uid: userId,
                ...userData,
                ...updateData
            }
        };
    } catch (error) {
        return handleError(error);
    }
});

exports.deleteUser = functions.https.onCall(async (data, context) => {
    try {
        if (!context.auth) {
            throw new AuthenticationError('Not authenticated');
        }

        const callerDoc = await admin.firestore().collection('users').doc(context.auth.uid).get();
        if (!callerDoc.exists || callerDoc.data().role !== 'Admin') {
            throw new AuthorizationError('Requires admin privileges');
        }

        const { userId } = data;
        validateRequired({ userId });

        if (userId === context.auth.uid) {
            throw new ValidationError('Cannot delete your own account');
        }

        // Delete auth user
        await admin.auth().deleteUser(userId);

        // Soft delete in Firestore
        await admin.firestore().collection('users').doc(userId).update({
            deleted: true,
            deletedAt: admin.firestore.FieldValue.serverTimestamp(),
            deletedBy: context.auth.uid
        });

        return { success: true };
    } catch (error) {
        return handleError(error);
    }
});

exports.getUserProfile = functions.https.onCall(async (data, context) => {
    try {
        if (!context.auth) {
            throw new AuthenticationError('Not authenticated');
        }

        const userId = data.userId || context.auth.uid;
        const callerDoc = await admin.firestore().collection('users').doc(context.auth.uid).get();
        
        // Only admins can fetch other users' profiles
        if (userId !== context.auth.uid && (!callerDoc.exists || callerDoc.data().role !== 'Admin')) {
            throw new AuthorizationError('Insufficient permissions');
        }

        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new NotFoundError('User not found');
        }

        return {
            success: true,
            profile: {
                uid: userDoc.id,
                ...userDoc.data()
            }
        };
    } catch (error) {
        return handleError(error);
    }
});

exports.listUsers = functions.https.onCall(async (data, context) => {
    try {
        if (!context.auth) {
            throw new AuthenticationError('Not authenticated');
        }

        const callerDoc = await admin.firestore().collection('users').doc(context.auth.uid).get();
        if (!callerDoc.exists || callerDoc.data().role !== 'Admin') {
            throw new AuthorizationError('Requires admin privileges');
        }

        let query = admin.firestore().collection('users')
            .where('deleted', '==', false)
            .orderBy('name');

        if (data.role) {
            query = query.where('role', '==', data.role);
        }

        const limit = data.limit || 50;
        query = query.limit(limit);

        if (data.startAfter) {
            const startAfterDoc = await admin.firestore().collection('users').doc(data.startAfter).get();
            query = query.startAfter(startAfterDoc);
        }

        const snapshot = await query.get();
        const users = snapshot.docs.map(doc => ({
            uid: doc.id,
            ...doc.data()
        }));

        return {
            success: true,
            users,
            nextPageToken: users.length === limit ? users[users.length - 1].uid : null
        };
    } catch (error) {
        return handleError(error);
    }
});