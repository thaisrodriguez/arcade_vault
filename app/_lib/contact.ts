// Tipos y límites del formulario de contacto. No es un archivo "use server":
// la Server Action (app/about/actions.ts) solo puede exportar funciones async.

export type ContactValues = { name: string; email: string; message: string };

export type ContactState = {
  status: "idle" | "sent" | "error";
  name?: string; // solo en "sent": nombre recortado, para la terminal de éxito
  values?: ContactValues; // solo en "error": lo escrito, para no obligar a reescribirlo
};

export const CONTACT_LIMITS = { name: 80, email: 120, message: 2000 } as const;
