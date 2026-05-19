/**
 * Input Validation Utilities
 * Provides reusable validation functions for all service controllers
 */

class Validators {
  /**
   * Validate email format
   */
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email.trim());
  }

  /**
   * Validate phone format (flexible - allows common formats)
   */
  static isValidPhone(phone) {
    if (!phone) return true; // Optional field
    const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/;
    return typeof phone === 'string' && phoneRegex.test(phone.trim());
  }

  /**
   * Validate password (minimum 6 characters)
   */
  static isValidPassword(password) {
    return typeof password === 'string' && password.length >= 6;
  }

  /**
   * Validate positive number (for prices, amounts)
   */
  static isValidPositiveNumber(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
  }

  /**
   * Validate non-negative integer (for counts, IDs)
   */
  static isValidNonNegativeInt(value) {
    const num = parseInt(value);
    return !isNaN(num) && num >= 0 && Number.isInteger(num);
  }

  /**
   * Validate positive integer (for IDs)
   */
  static isValidPositiveInt(value) {
    const num = parseInt(value);
    return !isNaN(num) && num > 0 && Number.isInteger(num);
  }

  /**
   * Validate user type enum
   */
  static isValidUserType(userType) {
    return ['Customer', 'Concierge', 'Admin'].includes(userType);
  }

  /**
   * Validate loyalty tier enum
   */
  static isValidLoyaltyTier(tier) {
    return ['Silver', 'Gold', 'Platinum'].includes(tier);
  }

  /**
   * Validate watch condition enum
   */
  static isValidWatchCondition(condition) {
    return ['New', 'Pre-owned', 'Vintage'].includes(condition);
  }

  /**
   * Validate order status enum
   */
  static isValidOrderStatus(status) {
    return ['Pending', 'Authenticating', 'Shipped', 'Delivered'].includes(status);
  }

  /**
   * Validate payment method enum
   */
  static isValidPaymentMethod(method) {
    return ['Credit Card', 'Bank Transfer', 'Cash', 'Crypto'].includes(method);
  }

  /**
   * Validate watch movement enum
   */
  static isValidMovement(movement) {
    return ['Automatic', 'Manual', 'Quartz'].includes(movement);
  }

  /**
   * Validate string length
   */
  static isValidStringLength(value, minLength = 1, maxLength = 255) {
    if (!value) return false;
    const str = String(value).trim();
    return str.length >= minLength && str.length <= maxLength;
  }

  /**
   * Sanitize string (trim whitespace)
   */
  static sanitizeString(value) {
    return typeof value === 'string' ? value.trim() : value;
  }

  /**
   * Sanitize numeric value
   */
  static sanitizeNumber(value) {
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
  }

  /**
   * Sanitize integer value
   */
  static sanitizeInt(value) {
    const num = parseInt(value);
    return isNaN(num) ? null : num;
  }
}

module.exports = Validators;
