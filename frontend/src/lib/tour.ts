import type { UserOut } from "@/lib/api";

const NEW_ACCOUNT_DAYS = 7;
const tourKey = (userId: string) => `stratosphere-tour-seen-${userId}`;

/** New accounts get the tour once per browser; anyone can replay it from Settings. */
export function shouldStartTour(user: UserOut) {
  const age = Date.now() - new Date(user.created_at).getTime();
  if (age > NEW_ACCOUNT_DAYS * 24 * 60 * 60 * 1000) return false;
  try {
    return window.localStorage.getItem(tourKey(user.id)) === null;
  } catch {
    return false; // Storage is blocked: better no tour than one on every visit.
  }
}

export function markTourSeen(userId: string) {
  try {
    window.localStorage.setItem(tourKey(userId), "1");
  } catch {
    // Nothing to remember it in.
  }
}
