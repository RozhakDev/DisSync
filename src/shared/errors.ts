export function toErrorMessage(error: unknown, fallback = 'Unexpected error.'): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return typeof error === 'string' && error.length > 0 ? error : fallback;
}
