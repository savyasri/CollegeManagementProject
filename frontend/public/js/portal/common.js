// common.js - Shared portal functionality
import { signOutUser, getCurrentUserProfile } from '../auth/auth.js';
import { navigateTo } from '../router.js';
import { showSuccess, showError } from '../utils.js';
import { initAnnouncementBanner, getUnreadCount } from '../announcements/announcement-banner.js';

let logoutHandlers = [];
let announcementCleanup = null;

export function initPortalCommon() {
    // Clean up any existing handlers
    cleanup();
    
    // Initialize new handlers
    attachLogoutHandlers();
    updateUserProfileDisplay();
    
    // Initialize announcements
    announcementCleanup = initAnnouncementBanner();
    updateAnnouncementBadge();
}

function removeLogoutHandlers() {
    logoutHandlers.forEach(([element, handler]) => {
        element.removeEventListener('click', handler);
    });
    logoutHandlers = [];
}

export function attachLogoutHandlers() {
    const logoutButtons = document.querySelectorAll('[data-logout]');
    
    logoutButtons.forEach(button => {
        const handler = (event) => handleLogout(event, button);
        button.addEventListener('click', handler);
        logoutHandlers.push([button, handler]);
    });
}

async function handleLogout(event, button) {
    event.preventDefault();
    
    try {
        button.disabled = true;
        const originalText = button.textContent;
        button.textContent = 'Logging out...';
        
        const { success } = await signOutUser();
        
        if (success) {
            showSuccess('Logged out successfully');
            navigateTo('/login', true); // Skip history
        }
    } catch (error) {
        console.error('Logout error:', error);
        showError('Failed to log out. Please try again.');
        button.disabled = false;
        button.textContent = originalText;
    }
}

export async function updateUserProfileDisplay() {
    try {
        const profile = await getCurrentUserProfile();
        if (!profile) return;

        // Update user name display
        const nameElements = document.querySelectorAll('[data-user-name]');
        nameElements.forEach(element => {
            element.textContent = profile.name;
        });

        // Update user email display
        const emailElements = document.querySelectorAll('[data-user-email]');
        emailElements.forEach(element => {
            element.textContent = profile.email;
        });

        // Update role display
        const roleElements = document.querySelectorAll('[data-user-role]');
        roleElements.forEach(element => {
            element.textContent = profile.role;
        });
    } catch (error) {
        console.error('Error updating profile display:', error);
    }
}

/**
 * Update the announcement badge count
 */
async function updateAnnouncementBadge() {
    try {
        const count = await getUnreadCount();
        const navItems = document.querySelectorAll('[data-nav-item="announcements"]');
        
        navItems.forEach(item => {
            let badge = item.querySelector('.notification-badge');
            
            if (count > 0) {
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'notification-badge';
                    item.appendChild(badge);
                }
                badge.textContent = count > 99 ? '99+' : count;
            } else if (badge) {
                badge.remove();
            }
        });
    } catch (error) {
        console.error('Error updating announcement badge:', error);
    }
}

/**
 * Clean up all event listeners and subscriptions
 */
function cleanup() {
    removeLogoutHandlers();
    if (announcementCleanup) {
        announcementCleanup();
        announcementCleanup = null;
    }
}