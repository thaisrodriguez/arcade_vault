"use server";

import { Resend } from "resend";
import { CONTACT_LIMITS, type ContactState } from "../_lib/contact";

// Remitente de prueba de Resend: solo entrega al correo de la cuenta (CONTACT_TO_EMAIL).
const FROM = "Arcade Vault <onboarding@resend.dev>";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Se guardan los valores tal como los escribió la persona, por si hay que devolverlos.
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
  const name = raw.name.trim();
  const email = raw.email.trim();
  const message = raw.message.trim();

  // Campo trampa: si un bot lo rellena, se finge el éxito y no se envía nada.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { status: "sent", name };
  }

  const valid =
    name !== "" && name.length <= CONTACT_LIMITS.name &&
    email !== "" && email.length <= CONTACT_LIMITS.email && EMAIL_RE.test(email) &&
    message !== "" && message.length <= CONTACT_LIMITS.message;
  if (!valid) return { status: "error", values: raw };

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return { status: "error", values: raw };

  try {
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      replyTo: email,
      subject: `Arcade Vault · Mensaje de ${name}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\n${message}`,
    });
    if (error) return { status: "error", values: raw };
    return { status: "sent", name };
  } catch {
    // No se registran datos de la persona ni la clave.
    return { status: "error", values: raw };
  }
}
