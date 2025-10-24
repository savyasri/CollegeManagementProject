import { db, functions } from '../firebase-config.js';
import { collection, query, orderBy, limit, onSnapshot, doc, getDoc, getDocs, where } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-functions.js';

// Initialize Cloud Functions
const createAnnouncementFn = httpsCallable(functions, 'createAnnouncement');
const updateAnnouncementFn = httpsCallable(functions, 'updateAnnouncement');
const deleteAnnouncementFn = httpsCallable(functions, 'deleteAnnouncement');
const getAnnouncementsFn = httpsCallable(functions, 'getAnnouncements');
const getAnnouncementByIdFn = httpsCallable(functions, 'getAnnouncementById');

/**
 * Subscribe to real-time announcement updates
 * @param {Function} callback Called with array of announcements whenever data changes
 * @param {Object} options Optional configuration (limitCount, priorityFilter)
 * @returns {Function} Unsubscribe function
 */
export function subscribeToAnnouncements(callback, options = {}) {
    try {
        const announcementsRef = collection(db, 'announcements');
        let q = query(announcementsRef, orderBy('timestamp', 'desc'));

        if (options.limitCount) {
            q = query(q, limit(options.limitCount));
        }

        if (options.priorityFilter) {
            q = query(q, where('priority', '==', options.priorityFilter));
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const announcements = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            callback(announcements);
        }, (error) => {
            console.error('Error subscribing to announcements:', error);
            throw error;
        });

        return unsubscribe;
    } catch (error) {
        console.error('Error setting up announcements subscription:', error);
        throw error;
    }
}

/**
 * Get recent announcements without real-time updates
 * @param {number} limitCount Maximum number of announcements to fetch
 * @returns {Promise<Array>} Array of announcement objects
 */
export async function getRecentAnnouncements(limitCount = 5) {
    try {
        const result = await getAnnouncementsFn({ limit: limitCount });
        return result.data.announcements;
    } catch (error) {
        console.error('Error fetching recent announcements:', error);
        throw error;
    }
}

/**
 * Get a single announcement by ID
 * @param {string} announcementId The announcement ID to fetch
 * @returns {Promise<Object>} Announcement object
 */
export async function getAnnouncementById(announcementId) {
    try {
        const result = await getAnnouncementByIdFn({ announcementId });
        return result.data.announcement;
    } catch (error) {
        console.error('Error fetching announcement:', error);
        throw error;
    }
}

/**
 * Create a new announcement
 * @param {Object} announcementData Announcement data (title, content, priority)
 * @returns {Promise<Object>} Created announcement data
 */
export async function createAnnouncement(announcementData) {
    try {
        // Validate required fields
        if (!announcementData.title || !announcementData.content || !announcementData.priority) {
            throw new Error('Missing required fields');
        }

        const result = await createAnnouncementFn(announcementData);
        return result.data;
    } catch (error) {
        console.error('Error creating announcement:', error);
        throw error;
    }
}

/**
 * Update an existing announcement
 * @param {string} announcementId Announcement ID to update
 * @param {Object} updates Fields to update
 * @returns {Promise<Object>} Updated announcement data
 */
export async function updateAnnouncement(announcementId, updates) {
    try {
        if (!announcementId || Object.keys(updates).length === 0) {
            throw new Error('Invalid update parameters');
        }

        const result = await updateAnnouncementFn({
            announcementId,
            ...updates
        });
        return result.data;
    } catch (error) {
        console.error('Error updating announcement:', error);
        throw error;
    }
}

/**
 * Delete an announcement
 * @param {string} announcementId Announcement ID to delete
 * @returns {Promise<Object>} Success response
 */
export async function deleteAnnouncement(announcementId) {
    try {
        if (!announcementId) {
            throw new Error('Announcement ID required');
        }

        const result = await deleteAnnouncementFn({ announcementId });
        return result.data;
    } catch (error) {
        console.error('Error deleting announcement:', error);
        throw error;
    }
}

/**
 * Get CSS color class for priority level
 * @param {string} priority Priority level
 * @returns {string} CSS color class
 */
export function getPriorityColor(priority) {
    const colors = {
        urgent: 'priority-urgent',
        high: 'priority-high',
        medium: 'priority-medium',
        low: 'priority-low'
    };
    return colors[priority] || 'priority-low';
}

/**
 * Get user-friendly label for priority level
 * @param {string} priority Priority level
 * @returns {string} Formatted priority label
 */
export function getPriorityLabel(priority) {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
}