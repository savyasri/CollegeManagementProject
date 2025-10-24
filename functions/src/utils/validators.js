/**
 * Utility functions for validating data in Cloud Functions
 */

/**
 * Validate email format
 * @param {string} email - Email address to validate
 * @return {boolean} True if email is valid
 */
export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

/**
 * Validate user role
 * @param {string} role - Role to validate
 * @return {boolean} True if role is valid
 */
export function validateRole(role) {
  const validRoles = ['Admin', 'Faculty', 'Student'];
  return validRoles.includes(role);
}

/**
 * Validate Firebase UID format
 * @param {string} uid - User ID to validate
 * @return {boolean} True if UID format is valid
 */
export function validateUID(uid) {
  // Firebase UIDs are typically 28 characters
  const re = /^[A-Za-z0-9]{28}$/;
  return re.test(uid);
}

/**
 * Check if all required fields are present and non-empty
 * @param {Object} data - Object containing fields to validate
 * @param {Array<string>} requiredFields - Array of required field names
 * @return {boolean} True if all required fields are present and non-empty
 */
export function validateRequired(data, requiredFields) {
  return requiredFields.every((field) => {
    const value = data[field];
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim() !== '';
    return true;
  });
}

/**
 * Validate a date is not in the future
 * @param {Date} date - Date to validate
 * @return {boolean} True if date is valid and not in future
 */
export function validatePastDate(date) {
  const now = new Date();
  return date instanceof Date && !isNaN(date) && date <= now;
}

/**
 * Validate grade value
 * @param {number} grade - Grade value to validate
 * @return {boolean} True if grade is valid
 */
export function validateGrade(grade) {
  return typeof grade === 'number' && grade >= 0 && grade <= 100;
}

/**
 * Validate file size
 * @param {number} sizeInBytes - File size in bytes
 * @param {number} maxSizeInMB - Maximum allowed size in MB
 * @return {boolean} True if file size is within limit
 */
export function validateFileSize(sizeInBytes, maxSizeInMB = 5) {
  const maxBytes = maxSizeInMB * 1024 * 1024;
  return sizeInBytes <= maxBytes;
}

/**
 * Validate file type
 * @param {string} mimeType - File MIME type
 * @param {Array<string>} allowedTypes - Array of allowed MIME types
 * @return {boolean} True if file type is allowed
 */
export function validateFileType(mimeType, allowedTypes) {
  return allowedTypes.includes(mimeType);
}