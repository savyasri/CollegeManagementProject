// login-controller.js - Login page controller
import { signIn, sendPasswordReset } from './auth.js';
import { navigateTo } from '../router.js';
import { showError, showSuccess, showLoading, hideLoading, validateEmail } from '../utils.js';

export function initLoginPage() {
    const form = document.querySelector('[data-login-form]') || document.getElementById('loginForm');
    const forgotPasswordLink = document.getElementById('forgotPassword');
    
    if (form) {
        form.addEventListener('submit', handleLoginSubmit);
    }
    
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', handleForgotPassword);
    }

    // Add input validation
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    if (emailInput) {
        emailInput.addEventListener('blur', () => {
            validateLoginInput(emailInput, validateEmail(emailInput.value), 
                'Please enter a valid email address');
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener('blur', () => {
            validateLoginInput(passwordInput, passwordInput.value.length > 0,
                'Password is required');
        });
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const email = form.email.value.trim();
    const password = form.password.value;
    const submitButton = form.querySelector('button[type="submit"]');
    const { isValid, errors } = validateLoginForm(email, password);

    if (!isValid) {
        Object.entries(errors).forEach(([field, message]) => {
            showError(message, document.getElementById(field));
        });
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = 'Logging in...';
        showLoading();

        const { success, profile } = await signIn(email, password);
        
        if (success && profile) {
            hideLoading();
            showSuccess('Login successful');

            // Map role to portal path
            const portalPaths = {
                'Admin': '/admin',
                'Faculty': '/faculty',
                'Student': '/student'
            };
            
            navigateTo(portalPaths[profile.role] || '/login');
        }
    } catch (error) {
        console.error('Login error:', error);
        hideLoading();
        showError(getErrorMessage(error.code));
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Login';
    }
}

async function handleForgotPassword(event) {
    event.preventDefault();

    const emailInput = document.getElementById('email');
    const email = emailInput.value.trim();

    if (!email || !validateEmail(email)) {
        showError('Please enter a valid email address', emailInput);
        return;
    }

    try {
        showLoading();
        await sendPasswordReset(email);
        hideLoading();
        showSuccess('Password reset email sent. Please check your inbox.');
    } catch (error) {
        console.error('Password reset error:', error);
        hideLoading();
        showError(getErrorMessage(error.code));
    }
}

function validateLoginInput(input, isValid, errorMessage) {
    const errorElement = document.getElementById('errorMessage');
    if (!isValid) {
        input.classList.add('is-invalid');
        if (errorElement) {
            errorElement.textContent = errorMessage;
            errorElement.style.display = 'block';
        }
    } else {
        input.classList.remove('is-invalid');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }
}

function validateLoginForm(email, password) {
    const errors = {};
    
    if (!email || !validateEmail(email)) {
        errors.email = 'Please enter a valid email address';
    }
    
    if (!password) {
        errors.password = 'Password is required';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
}

function getErrorMessage(errorCode) {
    const errorMessages = {
        'auth/invalid-email': 'Invalid email address format',
        'auth/user-disabled': 'This account has been disabled',
        'auth/user-not-found': 'No account found with this email',
        'auth/wrong-password': 'Incorrect password',
        'auth/too-many-requests': 'Too many login attempts. Please try again later.',
        'auth/invalid-credential': 'Invalid login credentials',
        'auth/network-request-failed': 'Network error. Please check your connection.'
    };

    return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.';
}