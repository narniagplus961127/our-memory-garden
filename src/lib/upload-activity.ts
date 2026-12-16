type UploadActivity = {
  hasUnfinished: () => boolean;
  stop: (accountId: string) => void;
};

const activities = new Map<"photo" | "music", UploadActivity>();
const listeners = new Set<() => void>();

// Registered by the admin layout after hydration and kept for this document.
export function registerUploadActivity(
  kind: "photo" | "music",
  activity: UploadActivity,
) {
  const wasActive = activities.size > 0;
  activities.set(kind, activity);
  if (!wasActive) listeners.forEach((listener) => listener());
}

export function subscribeToUploadActivity(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const hasUploadActivity = () => activities.size > 0;
export const noUploadActivity = () => false;
export const hasUnfinishedUploads = () =>
  [...activities.values()].some((activity) => activity.hasUnfinished());

export function stopUploads(accountId: string) {
  for (const activity of activities.values()) activity.stop(accountId);
}
