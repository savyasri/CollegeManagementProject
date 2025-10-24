import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { validateRequired } from '../utils/validators.js';
import { AuthenticationError, AuthorizationError, ValidationError, NotFoundError, handleError, assert } from '../utils/errors.js';

// Validate priority level
function validatePriority(priority) {
    const validPriorities = ['low', 'medium', 'high', 'urgent'];
    assert(
        validPriorities.includes(priority),
        'Invalid priority level. Must be one of: low, medium, high, urgent'
    );
    return true;
}

// Verify caller has Admin role
async function verifyAdminRole(uid) {
    const userDoc = await admin.firestore().collection('users').doc(uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'Admin') {
        throw new AuthorizationError('Only Admins can perform this operation');
    }
}

// Create new announcement
export const createAnnouncement = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('User must be authenticated');
        }

        // Verify Admin role
        await verifyAdminRole(context.auth.uid);

        // Validate required fields
        assert(
            validateRequired(data, ['title', 'content', 'priority']),
            'Missing required fields: title, content, priority'
        );
        validatePriority(data.priority);

        // Create announcement document
        const announcementRef = admin.firestore().collection('announcements').doc();
        await announcementRef.set({
            title: data.title,
            content: data.content,
            priority: data.priority,
            createdBy: context.auth.uid,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });

        functions.logger.info('Announcement created', {
            announcementId: announcementRef.id,
            createdBy: context.auth.uid
        });

        return {
            success: true,
            announcementId: announcementRef.id
        };
    } catch (error) {
        return handleError(error);
    }
});

// Update existing announcement
export const updateAnnouncement = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('User must be authenticated');
        }

        // Verify Admin role
        await verifyAdminRole(context.auth.uid);

        // Validate input
        assert(
            validateRequired(data, ['announcementId']),
            'Missing required field: announcementId'
        );
        assert(
            data.title || data.content || data.priority,
            'At least one field (title, content, or priority) must be provided for update'
        );

        // Get announcement document
        const announcementRef = admin.firestore().collection('announcements').doc(data.announcementId);
        const announcement = await announcementRef.get();

        if (!announcement.exists) {
            throw new NotFoundError('Announcement not found');
        }

        // Prepare update data
        const updateData = {};
        if (data.title) updateData.title = data.title;
        if (data.content) updateData.content = data.content;
        if (data.priority) {
            validatePriority(data.priority);
            updateData.priority = data.priority;
        }

        updateData.updatedAt = admin.firestore.FieldValue.serverTimestamp();
        updateData.updatedBy = context.auth.uid;

        // Update document
        await announcementRef.update(updateData);

        functions.logger.info('Announcement updated', {
            announcementId: data.announcementId,
            updatedBy: context.auth.uid
        });

        return {
            success: true,
            announcement: {
                id: data.announcementId,
                ...announcement.data(),
                ...updateData
            }
        };
    } catch (error) {
        return handleError(error);
    }
});

// Delete announcement
export const deleteAnnouncement = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('User must be authenticated');
        }

        // Verify Admin role
        await verifyAdminRole(context.auth.uid);

        // Validate input
        assert(
            validateRequired(data, ['announcementId']),
            'Missing required field: announcementId'
        );

        // Check announcement exists
        const announcementRef = admin.firestore().collection('announcements').doc(data.announcementId);
        const announcement = await announcementRef.get();

        if (!announcement.exists) {
            throw new NotFoundError('Announcement not found');
        }

        // Delete document
        await announcementRef.delete();

        functions.logger.info('Announcement deleted', {
            announcementId: data.announcementId,
            deletedBy: context.auth.uid
        });

        return { success: true };
    } catch (error) {
        return handleError(error);
    }
});

// Get announcements with filtering and pagination
export const getAnnouncements = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('User must be authenticated');
        }

        // Build query
        let query = admin.firestore().collection('announcements');

        // Apply filters
        if (data?.priority) {
            validatePriority(data.priority);
            query = query.where('priority', '==', data.priority);
        }

        // Apply ordering
        const orderBy = data?.orderBy || 'timestamp';
        const order = data?.order || 'desc';
        query = query.orderBy(orderBy, order);

        // Apply pagination
        const limit = Math.min(data?.limit || 10, 50); // Max 50 items per page
        query = query.limit(limit);

        // Execute query
        const snapshot = await query.get();
        const announcements = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return {
            success: true,
            announcements
        };
    } catch (error) {
        return handleError(error);
    }
});

// Get single announcement by ID
export const getAnnouncementById = functions.https.onCall(async (data, context) => {
    try {
        // Verify authentication
        if (!context.auth) {
            throw new AuthenticationError('User must be authenticated');
        }

        // Validate input
        validateRequired(data, ['announcementId']);

        // Get announcement
        const doc = await admin.firestore().collection('announcements').doc(data.announcementId).get();

        if (!doc.exists) {
            throw new NotFoundError('Announcement not found');
        }

        return {
            success: true,
            announcement: {
                id: doc.id,
                ...doc.data()
            }
        };
    } catch (error) {
        return handleError(error);
    }
});