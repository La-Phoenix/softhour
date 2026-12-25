"use client";
import { useActionState } from "react";
import { login, type FormState } from "../actions";

export default function Login() {
  const [s, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <form action={action} className="cardx" style={{ width: "min(400px,100%)", padding: 36 }}>
        <div className="logo" style={{ marginBottom: 6, display: "flex", alignItems: "baseline", gap: 7 }}><span className="sc" style={{ fontSize: 38 }}>Soft</span><span className="h" style={{ fontSize: 26 }}>Hour</span></div>
        <p className="t" style={{ margin: "0 0 26px", color: "var(--muted)" }}>Owner sign in</p>
        <label className="lab" htmlFor="pw">Password</label>
        <input id="pw" name="password" type="password" className="inp" autoComplete="current-password" required autoFocus aria-invalid={s.error ? true : undefined} aria-describedby={s.error ? "pw-err" : undefined} />
        {s.error && <p className="err" id="pw-err" role="alert">{s.error}</p>}
        <button className="abtn solid" style={{ width: "100%", marginTop: 18 }} disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
