import { subscribeToAnnouncements, getPriorityColor, getPriorityLabel } from './announcement-service.js';
import { formatDate, createElement, storage } from '../utils.js';
import { getCurrentUserProfile } from '../auth/auth.js';

let unsubscribe = null;

/**
 * Initialize the announcement banner
 * @param {string} containerId Container element ID
 * @returns {Function} Cleanup function
 */
export function initAnnouncementBanner(containerId = 'announcement-banner-container') {
    try {
        // Find or create container
        let container = document.getElementById(containerId);
        if (!container) {
            container = createElement('div', {
                id: containerId,
                className: 'announcement-banner-wrapper'
            });
            const mainContent = document.querySelector('main');
            if (mainContent) {
                mainContent.insertBefore(container, mainContent.firstChild);
            }
        }

        // Set up real-time listener
        unsubscribe = subscribeToAnnouncements(async (announcements) => {
            const dismissedAnnouncements = await getReadAnnouncements();
            const visibleAnnouncements = announcements.filter(
                announcement => !dismissedAnnouncements.includes(announcement.id)
            );
            renderAnnouncementBanner(visibleAnnouncements, container);
        }, { limitCount: 5 });

        // Return cleanup function
        return () => {
            if (unsubscribe) {
                unsubscribe();
                unsubscribe = null;
            }
        };
    } catch (error) {
        console.error('Error initializing announcement banner:', error);
        throw error;
    }
}

/**
 * Render the announcement banner with provided announcements
 * @param {Array} announcements Announcements to display
 * @param {HTMLElement} container Container element
 */
function renderAnnouncementBanner(announcements, container) {
    try {
        // Clear existing content
        container.innerHTML = '';

        if (!announcements.length) {
            container.style.display = 'none';
            return;
        }

        // Show container
        container.style.display = 'block';

        // Create announcement cards
        announcements.forEach(announcement => {
            const card = createAnnouncementCard(announcement);
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Error rendering announcement banner:', error);
        throw error;
    }
}

/**
 * Create an announcement card element
 * @param {Object} announcement Announcement data
 * @returns {HTMLElement} Card element
 */
function createAnnouncementCard(announcement) {
    const card = createElement('div', {
        className: `announcement-card priority-${getPriorityColor(announcement.priority)}`,
        'data-announcement-id': announcement.id
    });

    // Priority badge
    const badge = createElement('span', {
        className: `priority-badge priority-${getPriorityColor(announcement.priority)}`,
        textContent: getPriorityLabel(announcement.priority)
    });

    // Title
    const title = createElement('h3', {
        className: 'announcement-title',
        textContent: announcement.title
    });

    // Content (truncated)
    const content = createElement('p', {
        className: 'announcement-content',
        textContent: announcement.content
    });

    // Add expand/collapse if content is long
    if (announcement.content.length > 150) {
        content.classList.add('truncated');
        content.setAttribute('data-full-content', announcement.content);
        content.textContent = announcement.content.slice(0, 150) + '...';
        
        card.addEventListener('click', (e) => {
            if (!e.target.matches('.announcement-dismiss')) {
                content.classList.toggle('truncated');
                if (content.classList.contains('truncated')) {
                    content.textContent = announcement.content.slice(0, 150) + '...';
                } else {
                    content.textContent = content.getAttribute('data-full-content');
                }
            }
        });
    }

    // Timestamp
    const timestamp = createElement('span', {
        className: 'announcement-timestamp',
        textContent: formatDate(announcement.timestamp.toDate())
    });

    // Dismiss button
    const dismissBtn = createElement('button', {
        className: 'announcement-dismiss',
        innerHTML: '&times;'
    });
    dismissBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissAnnouncement(announcement.id);
    });

    // Assemble card
    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(content);
    card.appendChild(timestamp);
    card.appendChild(dismissBtn);

    return card;
}

/**
 * Mark an announcement as read/dismissed
 * @param {string} announcementId Announcement ID
 */
async function dismissAnnouncement(announcementId) {
    try {
        const profile = await getCurrentUserProfile();
        if (!profile) return;

        const dismissedList = await getReadAnnouncements();
        if (!dismissedList.includes(announcementId)) {
            dismissedList.push(announcementId);
        }

        // Store updated list
        storage.set(`dismissed_announcements_${profile.uid}`, dismissedList);

        // Hide announcement with animation
        const card = document.querySelector(`[data-announcement-id="${announcementId}"]`);
        if (card) {
            card.classList.add('dismissing');
            setTimeout(() => {
                card.remove();
                // Hide container if no announcements left
                const container = document.getElementById('announcement-banner-container');
                if (container && !container.children.length) {
                    container.style.display = 'none';
                }
            }, 300);
        }
    } catch (error) {
        console.error('Error dismissing announcement:', error);
        throw error;
    }
}

/**
 * Get list of dismissed announcement IDs
 * @returns {Promise<Array>} Array of dismissed announcement IDs
 */
async function getReadAnnouncements() {
    try {
        const profile = await getCurrentUserProfile();
        if (!profile) return [];

        const dismissed = storage.get(`dismissed_announcements_${profile.uid}`);
        return dismissed || [];
    } catch (error) {
        console.error('Error getting read announcements:', error);
        return [];
    }
}

/**
 * Clear all dismissed announcements
 */
async function clearReadAnnouncements() {
    try {
        const profile = await getCurrentUserProfile();
        if (!profile) return;

        storage.remove(`dismissed_announcements_${profile.uid}`);
        
        // Refresh banner
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        initAnnouncementBanner();
    } catch (error) {
        console.error('Error clearing read announcements:', error);
        throw error;
    }
}

/**
 * Get count of unread announcements
 * @returns {Promise<number>} Number of unread announcements
 */
export async function getUnreadCount() {
    try {
        const profile = await getCurrentUserProfile();
        if (!profile) return 0;

        const [announcements, dismissedList] = await Promise.all([
            subscribeToAnnouncements(() => {}, { limitCount: 10 })(),
            getReadAnnouncements()
        ]);

        return announcements.filter(a => !dismissedList.includes(a.id)).length;
    } catch (error) {
        console.error('Error getting unread count:', error);
        return 0;
    }
}