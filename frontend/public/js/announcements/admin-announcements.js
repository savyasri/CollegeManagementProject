import { 
    createAnnouncement, 
    updateAnnouncement, 
    deleteAnnouncement, 
    subscribeToAnnouncements,
    getPriorityColor,
    getPriorityLabel 
} from './announcement-service.js';
import { showSuccess, showError, showLoading, hideLoading, formatDate, createElement } from '../utils.js';
import { getCurrentUserProfile } from '../auth/auth.js';

let unsubscribe = null;

/**
 * Initialize the Admin announcements management page
 */
export async function initAdminAnnouncementsPage() {
    try {
        // Verify Admin role
        const profile = await getCurrentUserProfile();
        if (!profile || profile.role !== 'Admin') {
            showError('Only Admins can access this page');
            return;
        }

        // Set up page layout
        const container = document.getElementById('admin-content');
        if (!container) return;

        container.innerHTML = `
            <div class="admin-section announcements-management">
                <div class="admin-toolbar">
                    <h2>Manage Announcements</h2>
                    <button class="btn btn-primary" id="create-announcement">
                        Create New Announcement
                    </button>
                </div>
                <div class="admin-table-container">
                    <table class="admin-table announcements-table">
                        <thead>
                            <tr>
                                <th>Priority</th>
                                <th>Title</th>
                                <th>Content</th>
                                <th>Created By</th>
                                <th>Created Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
        `;

        // Add event listeners
        document.getElementById('create-announcement')
            .addEventListener('click', () => showAnnouncementModal());

        // Set up real-time listener
        unsubscribe = subscribeToAnnouncements((announcements) => {
            renderAnnouncementsTable(announcements);
        });

    } catch (error) {
        console.error('Error initializing announcements page:', error);
        showError('Failed to initialize announcements management');
    }
}

/**
 * Render the announcements table
 * @param {Array} announcements Array of announcements
 */
function renderAnnouncementsTable(announcements) {
    const tbody = document.querySelector('.announcements-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!announcements.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">No announcements yet</td>
            </tr>
        `;
        return;
    }

    announcements.forEach(announcement => {
        const tr = createElement('tr');
        
        // Priority badge
        const priorityTd = createElement('td');
        const badge = createElement('span', {
            className: `priority-badge priority-${getPriorityColor(announcement.priority)}`,
            textContent: getPriorityLabel(announcement.priority)
        });
        priorityTd.appendChild(badge);

        // Title
        const titleTd = createElement('td', {
            textContent: announcement.title
        });

        // Content (truncated)
        const contentTd = createElement('td', {
            textContent: announcement.content.length > 100 
                ? announcement.content.slice(0, 100) + '...'
                : announcement.content
        });

        // Created By
        const createdByTd = createElement('td', {
            textContent: announcement.createdBy
        });

        // Created Date
        const dateTd = createElement('td', {
            textContent: formatDate(announcement.timestamp.toDate())
        });

        // Actions
        const actionsTd = createElement('td');
        const editBtn = createElement('button', {
            className: 'btn btn-sm btn-outline-primary mr-2',
            textContent: 'Edit'
        });
        editBtn.addEventListener('click', () => showAnnouncementModal(announcement));

        const deleteBtn = createElement('button', {
            className: 'btn btn-sm btn-outline-danger',
            textContent: 'Delete'
        });
        deleteBtn.addEventListener('click', () => handleDeleteAnnouncement(announcement.id));

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);

        // Assemble row
        tr.appendChild(priorityTd);
        tr.appendChild(titleTd);
        tr.appendChild(contentTd);
        tr.appendChild(createdByTd);
        tr.appendChild(dateTd);
        tr.appendChild(actionsTd);

        tbody.appendChild(tr);
    });
}

/**
 * Show modal for creating/editing announcement
 * @param {Object} announcement Announcement to edit (null for create)
 */
function showAnnouncementModal(announcement = null) {
    const modal = createElement('div', {
        className: 'modal fade show',
        id: 'announcement-modal'
    });

    modal.innerHTML = `
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">
                        ${announcement ? 'Edit Announcement' : 'Create New Announcement'}
                    </h5>
                    <button type="button" class="close" data-dismiss="modal">×</button>
                </div>
                <div class="modal-body">
                    <form id="announcement-form">
                        <div class="form-group">
                            <label for="title">Title</label>
                            <input type="text" class="form-control" id="title" 
                                value="${announcement?.title || ''}" required>
                            <div class="invalid-feedback"></div>
                        </div>
                        <div class="form-group">
                            <label for="content">Content</label>
                            <textarea class="form-control" id="content" rows="4" 
                                required>${announcement?.content || ''}</textarea>
                            <div class="invalid-feedback"></div>
                        </div>
                        <div class="form-group">
                            <label for="priority">Priority</label>
                            <select class="form-control" id="priority" required>
                                <option value="low" ${announcement?.priority === 'low' ? 'selected' : ''}>Low</option>
                                <option value="medium" ${announcement?.priority === 'medium' ? 'selected' : ''}>Medium</option>
                                <option value="high" ${announcement?.priority === 'high' ? 'selected' : ''}>High</option>
                                <option value="urgent" ${announcement?.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
                            </select>
                            <div class="invalid-feedback"></div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">Cancel</button>
                    <button type="button" class="btn btn-primary" id="save-announcement">
                        ${announcement ? 'Update' : 'Create'}
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Add event listeners
    modal.querySelector('[data-dismiss="modal"]').addEventListener('click', closeAnnouncementModal);
    modal.querySelector('#save-announcement').addEventListener('click', () => {
        handleSubmitAnnouncement(announcement?.id);
    });

    // Show modal
    modal.style.display = 'block';
    document.body.classList.add('modal-open');
}

/**
 * Handle announcement form submission
 * @param {string} announcementId Announcement ID (null for create)
 */
async function handleSubmitAnnouncement(announcementId = null) {
    try {
        const form = document.getElementById('announcement-form');
        const formData = {
            title: form.title.value.trim(),
            content: form.content.value.trim(),
            priority: form.priority.value
        };

        // Validate form
        const validation = validateAnnouncementForm(formData);
        if (!validation.isValid) {
            Object.entries(validation.errors).forEach(([field, message]) => {
                const input = form[field];
                input.classList.add('is-invalid');
                input.nextElementSibling.textContent = message;
            });
            return;
        }

        // Show loading
        showLoading();
        const saveBtn = document.getElementById('save-announcement');
        saveBtn.disabled = true;

        // Create or update
        if (announcementId) {
            await updateAnnouncement(announcementId, formData);
            showSuccess('Announcement updated successfully');
        } else {
            await createAnnouncement(formData);
            showSuccess('Announcement created successfully');
        }

        // Close modal
        closeAnnouncementModal();

    } catch (error) {
        console.error('Error saving announcement:', error);
        showError('Failed to save announcement');
    } finally {
        hideLoading();
    }
}

/**
 * Handle announcement deletion
 * @param {string} announcementId Announcement ID to delete
 */
async function handleDeleteAnnouncement(announcementId) {
    if (!confirm('Are you sure you want to delete this announcement? This action cannot be undone.')) {
        return;
    }

    try {
        showLoading();
        await deleteAnnouncement(announcementId);
        showSuccess('Announcement deleted successfully');
    } catch (error) {
        console.error('Error deleting announcement:', error);
        showError('Failed to delete announcement');
    } finally {
        hideLoading();
    }
}

/**
 * Close and cleanup the announcement modal
 */
function closeAnnouncementModal() {
    const modal = document.getElementById('announcement-modal');
    if (modal) {
        document.body.classList.remove('modal-open');
        modal.remove();
    }
}

/**
 * Validate announcement form data
 * @param {Object} formData Form data to validate
 * @returns {Object} Validation result
 */
function validateAnnouncementForm(formData) {
    const errors = {};

    if (!formData.title || formData.title.length < 3) {
        errors.title = 'Title must be at least 3 characters';
    }

    if (!formData.content || formData.content.length < 10) {
        errors.content = 'Content must be at least 10 characters';
    }

    if (!['low', 'medium', 'high', 'urgent'].includes(formData.priority)) {
        errors.priority = 'Invalid priority level';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
}