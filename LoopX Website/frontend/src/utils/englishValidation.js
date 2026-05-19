// Forces all native HTML5 form validation messages to English,
// regardless of the user's browser language preference.

const messageFor = (input) => {
  const v = input.validity;
  const label = input.getAttribute('placeholder') || input.name || 'this field';

  if (v.valueMissing) return 'Please fill out this field.';
  if (v.typeMismatch) {
    if (input.type === 'email') return 'Please enter a valid email address.';
    if (input.type === 'url') return 'Please enter a valid URL.';
    return 'Please enter a valid value.';
  }
  if (v.patternMismatch) {
    return input.title || `Please match the requested format for ${label}.`;
  }
  if (v.tooShort) {
    return `Please lengthen this text to ${input.minLength} characters or more.`;
  }
  if (v.tooLong) {
    return `Please shorten this text to ${input.maxLength} characters or fewer.`;
  }
  if (v.rangeUnderflow) return `Value must be ${input.min} or greater.`;
  if (v.rangeOverflow) return `Value must be ${input.max} or less.`;
  if (v.stepMismatch) return 'Please enter a valid value.';
  if (v.badInput) return 'Please enter a valid value.';
  return 'Please enter a valid value.';
};

const handleInvalid = (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return;
  el.setCustomValidity(messageFor(el));
};

const handleInput = (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return;
  el.setCustomValidity('');
};

export const installEnglishValidation = () => {
  document.addEventListener('invalid', handleInvalid, true);
  document.addEventListener('input', handleInput, true);
  document.addEventListener('change', handleInput, true);
};

// ---------------------------------------------------------------
//  Password policy (must match the DB CHECK constraint
//  chk_users_password_min8 on users.password)
// ---------------------------------------------------------------
export const PASSWORD_MIN_LENGTH = 8;

/**
 * Validates a password against the LoopX policy.
 * Returns null when valid, or a human-readable error string when not.
 */
export const validatePassword = (password) => {
  if (password == null || password === '') {
    return 'Please enter a password.';
  }
  if (typeof password !== 'string') {
    return 'Password must be text.';
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }
  if (/\s/.test(password)) {
    return 'Password cannot contain spaces.';
  }
  return null;
};
