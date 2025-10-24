// auth.js - Core authentication module
import { auth, db } from '../firebase-config.js';
import { signInWithEmailAndPassword, signOut, sendPasswordResetEmail, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';
import { ValidationError } from '../utils.js';

// Cache for user profile
let userProfileCache = null;
let authStateInitialized = false;
let authStatePromise = null;

// Cache TTL in milliseconds (5 minutes)
const CACHE_TTL = 5 * 60 * 1000;

// Initialize auth state promise
function initAuthStatePromise() {
    if (!authStatePromise) {
        authStatePromise = new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(auth, (user) => {
                authStateInitialized = true;
                unsubscribe();
                resolve(user);
            });
        });
    }
    return authStatePromise;
}

export async function signIn(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const profile = await getCurrentUserProfile(true); // Force cache refresh
        
        if (!profile) {
            await signOut(auth);
            throw new ValidationError('Your account is not properly configured. Please contact an administrator.');
        }

        if (!profile.role || !profile.email || !profile.name) {
            await signOut(auth);
            throw new ValidationError('Invalid user profile. Required fields are missing.');
        }

        return { success: true, user: userCredential.user, profile };
    } catch (error) {
        console.error('Sign in error:', error);
        throw error;
    }
}

export async function signOutUser() {
    try {
        await signOut(auth);
        clearUserCache();
        return { success: true };
    } catch (error) {
        console.error('Sign out error:', error);
        throw error;
    }
}

export async function sendPasswordReset(email) {
    try {
        await sendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error('Password reset error:', error);
        throw error;
    }
}

export function getCurrentUser() {
    return auth.currentUser;
}

export async function getCurrentUserProfile(forceRefresh = false) {
    const user = getCurrentUser();
    if (!user) {
        clearUserCache();
        return null;
    }

    // Return cached profile if valid
    if (!forceRefresh && userProfileCache && 
        (Date.now() - userProfileCache.timestamp) < CACHE_TTL) {
        return userProfileCache.profile;
    }

    try {
        const doc = await db.collection('users').doc(user.uid).get();
        if (!doc.exists) {
            clearUserCache();
            return null;
        }

        const profile = { uid: doc.id, ...doc.data() };
        userProfileCache = { profile, timestamp: Date.now() };
        return profile;
    } catch (error) {
        console.error('Error fetching user profile:', error);
        clearUserCache();
        return null;
    }
}

export function onAuthStateChange(callback) {
    return onAuthStateChanged(auth, async (user) => {
        const profile = user ? await getCurrentUserProfile() : null;
        callback(user, profile);
    });
}

export async function initAuthState() {
    return initAuthStatePromise();
}

export function clearUserCache() {
    userProfileCache = null;
}

export function isAuthInitialized() {
    return authStateInitialized;
}