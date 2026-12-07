import axios from 'axios';

/** The API wraps errors as { success, message }. Surface the human message. */
export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
    if (!error.response) return 'Cannot reach the server. Check your connection.';
  }
  return error instanceof Error && error.message ? error.message : fallback;
};

export const extractApiError = getErrorMessage;
