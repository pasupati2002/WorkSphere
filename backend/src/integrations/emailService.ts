import dotenv from "dotenv";
import { Resend } from "resend";

dotenv.config();

export interface TransactionalEmail {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

let resendClient: Resend | null = null;

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
}

export async function sendTransactionalEmail(
  email: TransactionalEmail
) {
  const from = process.env.RESEND_FROM_EMAIL;

  if (!from) {
    throw new Error("RESEND_FROM_EMAIL is not configured.");
  }

  if (
    !email.to ||
    (Array.isArray(email.to) && email.to.length === 0) ||
    !email.subject.trim() ||
    !email.html.trim()
  ) {
    throw new Error("Email recipient, subject, and HTML content are required.");
  }

  const resend = getResendClient();

  const result = await resend.emails.send({
    from,
    to: email.to,
    subject: email.subject,
    html: email.html,
    ...(email.text ? { text: email.text } : {}),
  });

  if (result.error) {
    throw new Error(`Resend email delivery failed: ${result.error.message}`);
  }

  return result.data;
}
