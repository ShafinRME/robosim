import "server-only";
import { Resend } from "resend";

// Single shared Resend client instance. Reads the API key lazily (not at
// module load) so a missing env var fails inside sendEmail()'s try/catch
// instead of crashing the server at import time.
export function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set");
  }
  return new Resend(apiKey);
}
