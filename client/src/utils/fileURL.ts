const API_ORIGIN = new URL(
  import.meta.env.VITE_API_URL || 'https://sadat-academy-graduates-affairs.onrender.com',
  window.location.origin
).origin;

export const toFileUrl = (path?: string) =>
  path ? new URL(path, API_ORIGIN).href : undefined;
