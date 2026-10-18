import "server-only";
import { scopedDatabase } from "./query";

// Privileged server-only access for guarded admin actions and authenticated cron.
// Never export this from a Server Action or a client component.
export function getServiceClient() {
  return scopedDatabase({ userId: null, service: true });
}
