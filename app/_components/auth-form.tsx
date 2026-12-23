"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../_lib/supabase/client";

const NAME_MAX = 10;
const NAME_TAKEN = "ESE NOMBRE DE USUARIO YA ESTÁ EN USO.";
const NAME_EMPTY = "ESCRIBE UN NOMBRE DE USUARIO.";

function errorMessage(message: string, tab: "in" | "up"): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "CORREO O CONTRASEÑA INCORRECTOS.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "ESE CORREO YA TIENE UNA CUENTA. INICIA SESIÓN.";
  if (m.includes("at least") || m.includes("weak"))
    return "LA CONTRASEÑA DEBE TENER AL MENOS 6 CARACTERES.";
  if (
    m.includes("valid email") ||
    m.includes("invalid email") ||
    m.includes("is invalid")
  )
    return "ESCRIBE UN CORREO VÁLIDO.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "DEMASIADOS INTENTOS. ESPERA UN MOMENTO.";
  // El trigger que crea el perfil falla si dos registros simultáneos eligen el mismo nombre.
  if (
    tab === "up" &&
    (m.includes("duplicate key") ||
      m.includes("profiles_username") ||
      m.includes("database error"))
  )
    return NAME_TAKEN;
  return tab === "in"
    ? "NO SE PUDO INICIAR SESIÓN. INTÉNTALO DE NUEVO."
    : "NO SE PUDO CREAR LA CUENTA. INTÉNTALO DE NUEVO.";
}

export function AuthForm() {
  const router = useRouter();
  const [tab, setTab] = useState<"in" | "up">("in");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchTab = (next: "in" | "up") => {
    setTab(next);
    setError(null);
    setNameError(null);
  };

  /** Mensaje de error del usuario, o null si está libre. Si la consulta falla, no bloquea: el trigger es la última barrera. */
  const checkName = async (): Promise<string | null> => {
    const name = user.trim().toUpperCase().slice(0, NAME_MAX);
    if (!name) return NAME_EMPTY;
    const { data, error } = await createClient().rpc("username_available", { name });
    if (error) return null;
    return data ? null : NAME_TAKEN;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const supabase = createClient();
    try {
      if (tab === "in") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: pass,
        });
        if (error) return setError(errorMessage(error.message, tab));
      } else {
        const taken = await checkName();
        if (taken) return setNameError(taken);
        const name = user.trim().toUpperCase().slice(0, NAME_MAX);
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: pass,
          options: { data: { name } },
        });
        if (error) return setError(errorMessage(error.message, tab));
        // Con "Confirm email" activo no hay sesión: la cuenta existe pero no puede entrar aún.
        if (!data.session)
          return setError("CUENTA CREADA. REVISA TU CORREO PARA CONFIRMARLA.");
      }
      router.push("/");
    } catch {
      setError(errorMessage("", tab));
    } finally {
      setBusy(false);
    }
  };

  const guest = async () => {
    // Invitado = sin sesión (igual que antes): si había una cuenta abierta, se cierra.
    await createClient().auth.signOut();
    router.push("/");
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-faint)",
              letterSpacing: "0.16em",
              marginTop: 6,
            }}
          >
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={tab === "in" ? "on" : ""}
            onClick={() => switchTab("in")}
          >
            INICIAR SESIÓN
          </button>
          <button
            type="button"
            className={tab === "up" ? "on" : ""}
            onClick={() => switchTab("up")}
          >
            CREAR CUENTA
          </button>
        </div>

        <form onSubmit={submit}>
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor="av-user">Usuario</label>
              <input
                id="av-user"
                value={user}
                onChange={(e) => {
                  setUser(e.target.value);
                  setNameError(null);
                }}
                onBlur={async () => {
                  if (user.trim()) setNameError(await checkName());
                }}
                placeholder="px_kai"
                maxLength={NAME_MAX}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? "av-user-error" : undefined}
                required
              />
              {nameError && (
                <div
                  id="av-user-error"
                  role="alert"
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--magenta)",
                    letterSpacing: "0.08em",
                    marginTop: 6,
                  }}
                >
                  {nameError}
                </div>
              )}
            </div>
          )}
          <div className="field">
            <label htmlFor="av-email">Correo electrónico</label>
            <input
              id="av-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jugador@vault.gg"
              autoComplete="email"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="av-pass">Contraseña</label>
            <input
              id="av-pass"
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="••••••••"
              autoComplete={tab === "in" ? "current-password" : "new-password"}
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mono"
              style={{
                fontSize: 11,
                color: "var(--magenta)",
                letterSpacing: "0.08em",
                marginTop: 4,
              }}
            >
              {error}
            </div>
          )}

          <button
            className="btn lg"
            type="submit"
            disabled={busy}
            style={{ width: "100%", marginTop: 8 }}
          >
            {busy
              ? "CONECTANDO…"
              : tab === "in"
                ? "ENTRAR AL VAULT"
                : "CREAR Y JUGAR"}
          </button>
        </form>

        <button
          type="button"
          className="btn ghost"
          style={{ width: "100%", marginTop: 10 }}
          onClick={guest}
        >
          JUGAR COMO INVITADO
        </button>

        <div
          style={{
            marginTop: 18,
            textAlign: "center",
            fontSize: 11,
            color: "var(--ink-faint)",
            letterSpacing: "0.1em",
          }}
        >
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}
