import { db } from './firebase-config.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js';
import { showLoading, hideLoading, showError } from './utils.js';
import { initLoginPage } from './auth/login-controller.js';
import { initPortalCommon } from './portal/common.js';
import { getCurrentUserProfile } from './auth/auth.js';
import { initAdminAnnouncementsPage } from './announcements/admin-announcements.js';

// Cache for user profile and templates
let cachedUserProfile = null;
const templateCache = new Map();

// Portal path mappings
const PORTAL_PATHS = {
    'Admin': '/admin',
    'Faculty': '/faculty',
    'Student': '/student'
};

// Define routes and their corresponding template files
const routes = {
    '/': 'login',
    '/login': 'login',
    '/admin': 'admin-dashboard',
    '/admin/announcements': 'admin-dashboard',
    '/faculty': 'faculty-dashboard',
    '/faculty/announcements': 'faculty-dashboard',
    '/student': 'student-dashboard',
    '/student/announcements': 'student-dashboard'
};

// Load template content
async function loadTemplate(name) {
  if (templateCache.has(name)) {
    return templateCache.get(name);
  }

  try {
    const response = await fetch(`templates/${name}.html`);
    if (!response.ok) throw new Error(`Failed to load template: ${name}`);
    const content = await response.text();
    templateCache.set(name, content);
    return content;
  } catch (error) {
    console.error('Template loading error:', error);
    throw error;
  }
}

// Get user role from Firestore
async function getUserRole(uid) {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data().role;
    }
    throw new Error('User role not found');
  } catch (error) {
    console.error('Error getting user role:', error);
    throw error;
  }
}

// Navigate to a specific route
export async function navigateTo(path, skipHistory = false) {
    showLoading();
    
    try {
        if (!skipHistory) {
            window.history.pushState({}, '', path);
        }
        await handleLocation();
    } catch (error) {
        console.error('Navigation error:', error);
        showError('Navigation failed. Please try again.');
    } finally {
        hideLoading();
    }
}

// Handle route changes
async function handleLocation() {
    const path = window.location.pathname;
    const portal = extractPortalFromPath(path);
    
    // Get current user profile
    const profile = await getCurrentUserProfile();
    
    // Handle authentication and routing
    if (!profile && path !== '/login') {
        return navigateTo('/login', true);
    }
    
    if (profile && path === '/login') {
        return navigateTo(PORTAL_PATHS[profile.role], true);
    }
    
    if (profile && portal && portal !== profile.role.toLowerCase()) {
        showError(`Access denied. Redirecting to your portal.`);
        return navigateTo(PORTAL_PATHS[profile.role], true);
    }
    
    // Load and render template
    const route = routes[path] || 'login';
    const content = await loadTemplate(route);
    document.getElementById('app').innerHTML = content;
    
    // Initialize controllers and update CSS
    document.body.className = `portal-${route}`;
    requestAnimationFrame(() => initializeTemplateControllers(path));
}

function extractPortalFromPath(path) {
    const portalMatches = path.match(/^\/(admin|faculty|student)/);
    return portalMatches ? portalMatches[1] : null;
}

async function initializeTemplateControllers(path) {
    const portal = extractPortalFromPath(path);
    if (portal) {
        await initPortalCommon();
    }

    // Update navigation highlighting
    updateActiveNavigation(path);
    
    // Initialize specific controllers based on route
    if (path === '/login') {
        initLoginController();
    } else if (path === '/admin/announcements') {
        const content = document.getElementById('admin-content');
        if (content) {
            content.innerHTML = '';  // Clear existing content
            await initAdminAnnouncementsPage();
        }
    }
}

/**
 * Update navigation highlighting based on current path
 * @param {string} path Current path
 */
function updateActiveNavigation(path) {
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    // Add active class to current nav item
    if (path.includes('/announcements')) {
        const announcementNav = document.querySelector('[data-nav-item="announcements"]');
        if (announcementNav) {
            const navItem = announcementNav.closest('.nav-item');
            if (navItem) {
                navItem.classList.add('active');
            }
        }
    }
}

// Initialize router
export function init() {
    // Handle browser back/forward buttons
    window.addEventListener('popstate', () => handleLocation());
    
    // Handle link clicks
    document.addEventListener('click', e => {
        if (e.target.matches('[data-link]')) {
            e.preventDefault();
            navigateTo(e.target.href);
        }
    });
    
    // Initial route handling
    handleLocation();
}