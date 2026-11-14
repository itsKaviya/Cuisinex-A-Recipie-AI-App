export const FREE_LIMITS = { scans: 10, recipeRequests: 5 };

// Reset counters when a new month starts
export function resetIfNewMonth(user) {
  const now = new Date().toISOString().slice(0, 7);
  if (user.usage.month !== now) {
    user.usage = { scans: 0, recipeRequests: 0, month: now };
  }
}
