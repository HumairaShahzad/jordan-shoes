export const ADMIN_NAME = 'Humaira';

// Returns the name to show for a logged-in user.
// Admins always see ADMIN_NAME; customers see their own name.
export function displayName(user) {
  if (!user) return '';
  if (user.role === 'admin') return ADMIN_NAME;
  return user.name || user.email;
}