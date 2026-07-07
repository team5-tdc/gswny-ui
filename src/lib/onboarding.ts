const KEY_PREFIX = "gswny-onboarded:";

export function isOnboarded(profileId: string): boolean {
  return localStorage.getItem(KEY_PREFIX + profileId) === "true";
}

export function markOnboarded(profileId: string): void {
  localStorage.setItem(KEY_PREFIX + profileId, "true");
}
