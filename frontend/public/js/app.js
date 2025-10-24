import { auth } from './firebase-config.js';
import { init as initRouter } from './router.js';
import { hideLoading, showError } from './utils.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js';

// Initialize the application
function initApp() {
  // Set up authentication state observer
  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log('User is signed in:', user.email);
    } else {
      console.log('User is signed out');
    }
    
    // Initialize router after auth state is determined
    initRouter();
    
    // Hide loading spinner
    hideLoading();
  }, (error) => {
    console.error('Auth state observer error:', error);
    showError('Failed to initialize application. Please refresh the page.');
  });
  
  // Handle global errors
  window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    showError('An unexpected error occurred. Please try again.');
  });
  
  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    showError('An unexpected error occurred. Please try again.');
  });
}

// Start the application when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);

// Export app initialization for potential reuse
export { initApp };