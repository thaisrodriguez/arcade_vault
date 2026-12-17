"use client";

import { useActionState, useState, type FormEvent } from "react";
import { sendContactMessage } from "../about/actions";
import { CONTACT_LIMITS, type ContactState } from "../_lib/contact";
import { useReveal } from "../_lib/use-reveal";

// Textos de la referencia (referencias/home-about/about.jsx), sin cambios.
const HIGHLIGHTS = [
  { icon: "HEART", text: "HECHO CON ❤️ PARA JUGADORES", color: "magenta" },
  { icon: "BROWSER", text: "JUEGOS EN HTML — CORREN EN CUALQUIER NAVEGADOR", color: "cyan" },
  { icon: "PLANT", text: "PROYECTO EN CONSTANTE CRECIMIENTO", color: "green" },
] as const;

/** Iconos pixel de 16x16 dibujados con rectángulos; el color lo da `currentColor`. */
function HighlightIcon({ kind }: { kind: (typeof HIGHLIGHTS)[number]["icon"] }) {
  const C = "currentColor";
  if (kind === "HEART")
    return (
      <svg className="hl-icon" viewBox="0 0 16 16" aria-hidden="true">
        <g fill={C}>
          <rect x="2" y="3" width="4" height="2" />
          <rect x="10" y="3" width="4" height="2" />
          <rect x="1" y="4" width="2" height="4" />
          <rect x="13" y="4" width="2" height="4" />
          <rect x="2" y="8" width="2" height="2" />
          <rect x="12" y="8" width="2" height="2" />
          <rect x="3" y="9" width="10" height="2" />
          <rect x="4" y="11" width="8" height="2" />
          <rect x="5" y="12" width="6" height="2" />
          <rect x="6" y="13" width="4" height="1" />
          <rect x="7" y="14" width="2" height="1" />
        </g>
      </svg>
    );
  if (kind === "BROWSER")
    return (
      <svg className="hl-icon" viewBox="0 0 16 16" aria-hidden="true">
        <g fill={C}>
          <rect x="1" y="2" width="14" height="12" fill="none" stroke={C} strokeWidth="1.4" />
          <rect x="1" y="2" width="14" height="3" />
          <rect x="3" y="3" width="1" height="1" fill="#0a0a0f" />
          <rect x="5" y="3" width="1" height="1" fill="#0a0a0f" />
          <rect x="7" y="3" width="1" height="1" fill="#0a0a0f" />
          <rect x="3" y="7" width="4" height="1" />
          <rect x="3" y="9" width="6" height="1" />
          <rect x="3" y="11" width="3" height="1" />
        </g>
      </svg>
    );
  return (
    <svg className="hl-icon" viewBox="0 0 16 16" aria-hidden="true">
      <g fill={C}>
        <rect x="7" y="2" width="2" height="10" />
        <rect x="4" y="4" width="3" height="2" />
        <rect x="9" y="6" width="3" height="2" />
        <rect x="3" y="3" width="2" height="2" />
        <rect x="11" y="5" width="2" height="2" />
        <rect x="3" y="12" width="10" height="2" />
        <rect x="4" y="14" width="8" height="1" />
      </g>
    </svg>
  );
}

export function About() {
  useReveal();

  const [state, formAction, pending] = useActionState<ContactState, FormData>(sendContactMessage, {
    status: "idle",
  });
  // Estado que la persona ya cerró (ENVIAR OTRO MENSAJE o REINTENTAR). Cada envío devuelve un objeto nuevo.
  const [closed, setClosed] = useState<ContactState | null>(null);
  const [shake, setShake] = useState(false);

  const showTerminal = state.status !== "idle" && state !== closed;
  const values = state.status === "error" ? state.values : undefined;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    const blank = ["name", "email", "message"].some((k) => String(fd.get(k) ?? "").trim() === "");
    if (blank) {
      // Igual que la referencia: el formulario tiembla y no se envía nada.
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    formAction(fd);
  };

  return (
    <div className="about fade-in">
      {/* ACERCA DE */}
      <section className="about-hero">
        <div className="kicker pixel neon-yellow">▸ ACERCA DE</div>
        <h1 className="about-title">ACERCA DE ARCADE VAULT</h1>
        <p className="about-mission">
          ARCADE VAULT nació del amor por los videojuegos clásicos. Nuestra misión es preservar y celebrar
          los arcades que definieron una generación, haciéndolos accesibles para todos, en cualquier lugar
          y sin costo.
        </p>

        <div className="highlight-row">
          {HIGHLIGHTS.map((h, i) => (
            <div
              key={h.icon}
              className={"highlight " + h.color}
              style={{ transitionDelay: i * 80 + "ms" }}
            >
              <HighlightIcon kind={h.icon} />
              <div className="hl-text pixel">{h.text}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Banner de píxeles entre los dos bloques */}
      <div className="about-divider reveal" aria-hidden="true">
        <div className="div-bar"></div>
        <div className="div-pixels">
          {Array.from({ length: 24 }).map((_, i) => (
            <span key={i} style={{ animationDelay: i * 80 + "ms" }}></span>
          ))}
        </div>
        <div className="div-bar"></div>
      </div>

      {/* CONTACTO */}
      <section className="about-contact reveal">
        <div className="contact-grid">
          <div className="contact-intro">
            <div className="kicker pixel neon-cyan">▸ CONTACTO</div>
            <h2 className="contact-title">CONTÁCTANOS</h2>
            <p className="contact-sub">
              ¿Tienes alguna sugerencia, quieres proponer un juego, o simplemente quieres saludar?
              Escríbenos.
            </p>
            <div className="contact-tips">
              <div className="tip"><span className="tip-led"></span>RESPUESTA EN 24-48H</div>
              <div className="tip"><span className="tip-led y"></span>SUGERENCIAS BIENVENIDAS</div>
              <div className="tip"><span className="tip-led m"></span>SIN SPAM, JAMÁS</div>
            </div>
          </div>

          <form className={"contact-form" + (shake ? " shake" : "")} onSubmit={onSubmit}>
            {showTerminal && state.status === "sent" && (
              <div className="terminal-success">
                <div className="term-bar">
                  <span className="dot r"></span><span className="dot y"></span><span className="dot g"></span>
                  <span className="term-title">VAULT-OS // TERMINAL</span>
                </div>
                <div className="term-body">
                  <div className="line"><span className="prompt">vault@arcade:~$</span> ./send_message --to=team</div>
                  <div className="line dim">[OK] Conectando con servidor…</div>
                  <div className="line dim">[OK] Validando contenido…</div>
                  <div className="line dim">[OK] Transmitiendo paquete…</div>
                  <div className="line success">
                    {"> MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, " + (state.name ?? "").toUpperCase() + "."}
                    <span className="caret">_</span>
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <button className="btn ghost" type="button" onClick={() => setClosed(state)}>
                      ENVIAR OTRO MENSAJE
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showTerminal && state.status === "error" && (
              <div className="terminal-success">
                <div className="term-bar">
                  <span className="dot r"></span><span className="dot y"></span><span className="dot g"></span>
                  <span className="term-title">VAULT-OS // TERMINAL</span>
                </div>
                <div className="term-body">
                  <div className="line"><span className="prompt">vault@arcade:~$</span> ./send_message --to=team</div>
                  <div className="line dim">[ERR] No se pudo transmitir el paquete.</div>
                  <div className="line error">&gt; NO SE PUDO ENVIAR EL MENSAJE. TUS DATOS SIGUEN AQUÍ.</div>
                  <div style={{ marginTop: 18 }}>
                    <button className="btn magenta" type="button" onClick={() => setClosed(state)}>
                      REINTENTAR
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!showTerminal && (
              <>
                <div className="field">
                  <label htmlFor="av-contact-name">NOMBRE</label>
                  <input
                    id="av-contact-name"
                    name="name"
                    maxLength={CONTACT_LIMITS.name}
                    placeholder="px_kai"
                    defaultValue={values?.name ?? ""}
                  />
                </div>
                <div className="field">
                  <label htmlFor="av-contact-email">CORREO ELECTRÓNICO</label>
                  <input
                    id="av-contact-email"
                    name="email"
                    type="email"
                    maxLength={CONTACT_LIMITS.email}
                    placeholder="jugador@vault.gg"
                    defaultValue={values?.email ?? ""}
                  />
                </div>
                <div className="field">
                  <label htmlFor="av-contact-message">MENSAJE</label>
                  <textarea
                    id="av-contact-message"
                    name="message"
                    rows={5}
                    maxLength={CONTACT_LIMITS.message}
                    placeholder="Cuéntanos qué tienes en mente…"
                    defaultValue={values?.message ?? ""}
                  ></textarea>
                </div>

                {/* Campo trampa: invisible para personas, lo rellenan los bots. */}
                <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
                  <label>
                    Sitio web
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>

                <button className="btn xl press" type="submit" disabled={pending} style={{ width: "100%" }}>
                  {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
