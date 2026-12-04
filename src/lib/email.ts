import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Resend's shared test sender works without a verified domain, but it only
// delivers to the address that owns the Resend account.
const from = process.env.EMAIL_FROM ?? "PLM Academy <onboarding@resend.dev>";

export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}) {
  if (!resend) {
    // No API key (local development): print the email instead of sending it.
    console.info(`\n[email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  const { error } = await resend.emails.send({ from, to, subject, text });
  if (error) {
    console.error("[email] Resend failed:", error);
    throw new Error("Could not send email");
  }
}
