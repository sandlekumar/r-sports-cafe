/**
 * Validation Utilities
 * Reusable field validators for booking-related requests.
 * Backend validation is mandatory regardless of frontend validation.
 */

const PHONE_REGEX = /^[+]?\d{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([0-1]?\d|2[0-3]):[0-5]\d$/;

const validators = {
  name: (val) => {
    if (!val || typeof val !== 'string') return 'Name is required';
    if (val.trim().length < 2) return 'Name must be at least 2 characters';
    if (val.trim().length > 100) return 'Name must be under 100 characters';
    return null;
  },

  phone: (val) => {
    if (!val || !String(val).trim()) return 'Mobile number is required';
    const cleaned = String(val).replace(/[\s\-().]/g, '');
    if (!PHONE_REGEX.test(cleaned)) return 'Please enter a valid 10-digit mobile number';
    return null;
  },

  email: (val) => {
    if (!val || typeof val !== 'string' || !val.trim()) return 'Email address is required';
    if (!EMAIL_REGEX.test(val.trim())) return 'Invalid email address';
    return null;
  },

  optionalEmail: (val) => {
    if (!val) return null;
    if (!EMAIL_REGEX.test(val.trim())) return 'Invalid email address';
    return null;
  },

  date: (val) => {
    if (!val) return 'Date is required';
    if (!DATE_REGEX.test(val)) return 'Date must be in YYYY-MM-DD format';
    const [y, m, d] = val.split('-').map(Number);
    const now = new Date();
    const todayNum = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    const targetNum = y * 10000 + m * 100 + d;
    if (targetNum < todayNum) return 'Date cannot be in the past';
    return null;
  },

  time: (val) => {
    if (!val) return 'Time is required';
    if (!TIME_REGEX.test(val)) return 'Time must be in HH:MM (24-hour) format';
    return null;
  },

  guestCount: (val, min = 1, max = 100) => {
    const n = parseInt(val, 10);
    if (isNaN(n)) return 'Guest count must be a number';
    if (n < min) return `Minimum guest count is ${min}`;
    if (n > max) return `Maximum guest count is ${max}`;
    return null;
  },

  requiredString: (val, fieldName) => {
    if (!val || typeof val !== 'string' || val.trim().length === 0) {
      return `${fieldName} is required`;
    }
    return null;
  },
};

/**
 * Validate a set of fields against the validators.
 * @param {Object} fields - { validatorKey: value }
 * @returns {{ isValid: boolean, errors: Object }}
 */
const validateFields = (fields) => {
  const errors = {};

  for (const [key, val] of Object.entries(fields)) {
    const validator = validators[key];
    if (validator) {
      const error = validator(val);
      if (error) errors[key] = error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Express middleware factory for request validation.
 * Usage: router.post('/bookings', validate({ name: req.body.name, ... }), controller)
 */
const validate = (extractFields) => (req, res, next) => {
  const fields = typeof extractFields === 'function'
    ? extractFields(req)
    : extractFields;

  const { isValid, errors } = validateFields(fields);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        fields: errors,
      },
    });
  }

  next();
};

module.exports = { validators, validateFields, validate };
