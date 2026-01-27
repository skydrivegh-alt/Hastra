/**
 * Formats Ghana phone numbers to the standard +233XXXXXXXXX format
 * Accepts various input formats and normalizes them
 */
export function formatGhanaPhone(input: string): string {
  if (!input || typeof input !== 'string') {
    throw new Error('Phone number is required');
  }

  // Remove all non-digit characters
  const digits = input.replace(/\D/g, '');

  // Handle different input formats
  if (digits.startsWith('233') && digits.length === 12) {
    // Already in +233XXXXXXXXX format without +
    return '+233' + digits.substring(3);
  } else if (digits.startsWith('233') && digits.length === 12) {
    // 233XXXXXXXXX format
    return '+233' + digits.substring(3);
  } else if (digits.startsWith('0') && digits.length === 10) {
    // 0XXXXXXXXX format (common in Ghana)
    return '+233' + digits.substring(1);
  } else if (digits.length === 9) {
    // XXXXXXXXX format (just the local number)
    return '+233' + digits;
  } else if (digits.length === 12 && digits.startsWith('233')) {
    // 233XXXXXXXXX without +
    return '+' + digits;
  }

  throw new Error('Invalid Ghana phone number format. Use 0244123456 or +233244123456');
}

/**
 * Validates if a phone number is in valid Ghana format
 */
export function isValidGhanaPhone(phone: string): boolean {
  try {
    const formatted = formatGhanaPhone(phone);
    const ghanaRegex = /^\+233\d{9}$/;
    return ghanaRegex.test(formatted);
  } catch {
    return false;
  }
}

/**
 * Formats phone for display (shows local format)
 */
export function displayGhanaPhone(phone: string): string {
  try {
    const formatted = formatGhanaPhone(phone);
    // Return in 0XXXXXXXXX format for display
    return '0' + formatted.substring(4);
  } catch {
    return phone; // Return original if formatting fails
  }
}