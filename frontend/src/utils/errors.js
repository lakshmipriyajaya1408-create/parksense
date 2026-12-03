/**
 * Centralized API error parsing utility
 */
export function parseApiError(error) {
  if (!error) return 'An unexpected error occurred.';

  // If already a plain string
  if (typeof error === 'string') return error;

  // Axios network error (backend down or unreachable)
  if (error.code === 'ERR_NETWORK' || !error.response) {
    return 'Cannot connect to ParkSense AI backend server. Please verify the backend is running at http://localhost:8000.';
  }

  const { status, data } = error.response;

  // Extract backend detail message
  let detail = data?.detail;
  if (Array.isArray(detail)) {
    // 422 Unprocessable Entity often returns a list of error objects
    detail = detail.map((err) => `${err.loc ? err.loc.join('.') + ': ' : ''}${err.msg}`).join(', ');
  } else if (typeof detail === 'object' && detail !== null) {
    detail = JSON.stringify(detail);
  }

  switch (status) {
    case 400:
      return detail || 'Invalid request. Please check your input parameters.';
    case 401:
      return detail || 'Session expired or invalid credentials. Please log in again.';
    case 403:
      return detail || 'Access denied. You do not have administrator permissions for this action.';
    case 404:
      return detail || 'The requested resource (lot, slot, or booking) was not found.';
    case 409:
      if (detail && detail.includes('No prediction model')) {
        return 'Prediction model has not been trained for this parking lot yet. An administrator must train it first.';
      }
      return detail || 'A conflict occurred (e.g., slot already reserved for this time).';
    case 422:
      return detail ? `Validation Error: ${detail}` : 'Invalid form submission data.';
    case 503:
      if (detail && detail.includes('Detector unavailable')) {
        return `AI Detector Unavailable: ${detail}`;
      }
      if (detail && detail.includes('Detector failed')) {
        return `YOLO Detection Error: ${detail}`;
      }
      return detail || 'AI Service temporarily unavailable.';
    case 500:
      return detail || 'Internal server error encountered in Python backend.';
    default:
      return detail || `Request failed with status ${status}`;
  }
}
