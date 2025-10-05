import { Alert } from 'react-native';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ValidationRule {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'email' | 'phone' | 'coordinates' | 'alert_type';
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
}

export class DataValidator {
  private static instance: DataValidator;

  private constructor() {}

  static getInstance(): DataValidator {
    if (!DataValidator.instance) {
      DataValidator.instance = new DataValidator();
    }
    return DataValidator.instance;
  }

  /**
   * Validate alert data
   */
  validateAlert(data: any): ValidationResult {
    const rules: ValidationRule[] = [
      { field: 'alert_type', required: true, type: 'alert_type' },
      { field: 'description', required: true, minLength: 5, maxLength: 500 },
      { field: 'location', required: true, type: 'coordinates' },
      { field: 'reportType', required: true, type: 'string' },
    ];

    return this.validate(data, rules);
  }

  /**
   * Validate user profile data
   */
  validateProfile(data: any): ValidationResult {
    const rules: ValidationRule[] = [
      { field: 'displayName', minLength: 2, maxLength: 50 },
      { field: 'firstName', minLength: 1, maxLength: 50 },
      { field: 'lastName', minLength: 1, maxLength: 50 },
      { field: 'email', type: 'email' },
      { field: 'phone', type: 'phone' },
    ];

    return this.validate(data, rules);
  }

  /**
   * Validate authentication data
   */
  validateAuth(data: any, type: 'login' | 'signup'): ValidationResult {
    const baseRules: ValidationRule[] = [
      { field: 'email', required: true, type: 'email' },
      { field: 'password', required: true, minLength: 6 },
    ];

    if (type === 'signup') {
      baseRules.push(
        { field: 'confirmPassword', required: true, custom: (value) => {
          return value !== data.password ? 'Passwords do not match' : null;
        }}
      );
    }

    return this.validate(data, baseRules);
  }

  /**
   * Validate location data
   */
  validateLocation(data: any): ValidationResult {
    const rules: ValidationRule[] = [
      { field: 'latitude', required: true, type: 'number', custom: (value) => {
        return (value < -90 || value > 90) ? 'Invalid latitude' : null;
      }},
      { field: 'longitude', required: true, type: 'number', custom: (value) => {
        return (value < -180 || value > 180) ? 'Invalid longitude' : null;
      }},
    ];

    return this.validate(data, rules);
  }

  /**
   * Validate event search parameters
   */
  validateEventSearch(data: any): ValidationResult {
    const rules: ValidationRule[] = [
      { field: 'query', maxLength: 100 },
      { field: 'radius', type: 'number', custom: (value) => {
        return (value < 1 || value > 100) ? 'Radius must be between 1-100 km' : null;
      }},
    ];

    return this.validate(data, rules);
  }

  /**
   * Generic validation method
   */
  private validate(data: any, rules: ValidationRule[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const rule of rules) {
      const value = data[rule.field];
      const fieldName = this.formatFieldName(rule.field);

      // Check required fields
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${fieldName} is required`);
        continue;
      }

      // Skip validation if field is not required and empty
      if (!rule.required && (value === undefined || value === null || value === '')) {
        continue;
      }

      // Type validation
      if (rule.type) {
        const typeError = this.validateType(value, rule.type, fieldName);
        if (typeError) {
          errors.push(typeError);
          continue;
        }
      }

      // Length validation
      if (rule.minLength && typeof value === 'string' && value.length < rule.minLength) {
        errors.push(`${fieldName} must be at least ${rule.minLength} characters`);
      }

      if (rule.maxLength && typeof value === 'string' && value.length > rule.maxLength) {
        errors.push(`${fieldName} must be no more than ${rule.maxLength} characters`);
      }

      // Pattern validation
      if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
        errors.push(`${fieldName} format is invalid`);
      }

      // Custom validation
      if (rule.custom) {
        const customError = rule.custom(value);
        if (customError) {
          errors.push(customError);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private validateType(value: any, type: string, fieldName: string): string | null {
    switch (type) {
      case 'string':
        if (typeof value !== 'string') {
          return `${fieldName} must be a string`;
        }
        break;

      case 'number':
        if (typeof value !== 'number' || isNaN(value)) {
          return `${fieldName} must be a valid number`;
        }
        break;

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (typeof value !== 'string' || !emailRegex.test(value.trim())) {
          return `${fieldName} must be a valid email address`;
        }
        break;

      case 'phone':
        const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
        if (typeof value !== 'string' || !phoneRegex.test(value.replace(/\s/g, ''))) {
          return `${fieldName} must be a valid phone number`;
        }
        break;

      case 'coordinates':
        if (!value || typeof value !== 'object' || !('latitude' in value) || !('longitude' in value)) {
          return `${fieldName} must contain latitude and longitude`;
        }
        if (typeof value.latitude !== 'number' || typeof value.longitude !== 'number') {
          return `${fieldName} coordinates must be numbers`;
        }
        break;

      case 'alert_type':
        const validTypes = ['safe', 'calm', 'crowded', 'suspicious', 'dangerous', 'lgbtqia', 'sos', 'event'];
        if (!validTypes.includes(value)) {
          return `${fieldName} must be one of: ${validTypes.join(', ')}`;
        }
        break;
    }

    return null;
  }

  private formatFieldName(field: string): string {
    // Convert camelCase to Title Case
    return field
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  /**
   * Sanitize user input
   */
  sanitizeInput(input: string, options: {
    maxLength?: number;
    allowHtml?: boolean;
    allowNewlines?: boolean;
  } = {}): string {
    let sanitized = input;

    // Remove null bytes and other control characters
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    // Trim whitespace
    sanitized = sanitized.trim();

    // Limit length
    if (options.maxLength) {
      sanitized = sanitized.substring(0, options.maxLength);
    }

    // Handle HTML
    if (!options.allowHtml) {
      sanitized = sanitized.replace(/<[^>]*>/g, '');
    }

    // Handle newlines
    if (!options.allowNewlines) {
      sanitized = sanitized.replace(/[\r\n]+/g, ' ');
    }

    return sanitized;
  }

  /**
   * Validate and sanitize alert description
   */
  validateAndSanitizeAlertDescription(description: string): { isValid: boolean; sanitized: string; error?: string } {
    const sanitized = this.sanitizeInput(description, {
      maxLength: 500,
      allowHtml: false,
      allowNewlines: true
    });

    if (sanitized.length < 5) {
      return {
        isValid: false,
        sanitized,
        error: 'Description must be at least 5 characters long'
      };
    }

    if (sanitized.length > 500) {
      return {
        isValid: false,
        sanitized,
        error: 'Description must be no more than 500 characters'
      };
    }

    return {
      isValid: true,
      sanitized
    };
  }

  /**
   * Show validation errors to user
   */
  showValidationErrors(result: ValidationResult): void {
    if (result.errors.length > 0) {
      Alert.alert(
        'Validation Error',
        result.errors.join('\n'),
        [{ text: 'OK' }]
      );
    }
  }

  /**
   * Check if data has potentially malicious content
   */
  hasMaliciousContent(data: any): boolean {
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /data:\s*text\/html/i,
      /vbscript:/i,
      /onload/i,
      /onerror/i,
    ];

    const checkValue = (value: any): boolean => {
      if (typeof value === 'string') {
        return suspiciousPatterns.some(pattern => pattern.test(value));
      }
      if (typeof value === 'object' && value !== null) {
        return Object.values(value).some(checkValue);
      }
      return false;
    };

    return checkValue(data);
  }
}

// Export singleton instance
export const dataValidator = DataValidator.getInstance();

// Utility functions
export const validateAlertData = (data: any): ValidationResult => {
  return dataValidator.validateAlert(data);
};

export const validateProfileData = (data: any): ValidationResult => {
  return dataValidator.validateProfile(data);
};

export const validateAuthData = (data: any, type: 'login' | 'signup'): ValidationResult => {
  return dataValidator.validateAuth(data, type);
};

export const sanitizeAlertDescription = (description: string) => {
  return dataValidator.validateAndSanitizeAlertDescription(description);
};

export const showValidationErrors = (result: ValidationResult) => {
  dataValidator.showValidationErrors(result);
};
