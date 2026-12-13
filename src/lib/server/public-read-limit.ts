import { limitRequest } from "./request-rate-limit";

// Shared across public document/collection JSON reads within a warm process.
// Apply before session lookup and database work, including authenticated reads.
export function limitPublicRead(request: Request) {
  return limitRequest(request, "public-data-read", 180);
}
