"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await signIn("credentials", { password: pw, redirect: false });
    if (r?.ok) window.location.href = "/";
    else { setErr("Wrong password"); setBusy(false); }
  }

  return (
    <main className="center">
      <form className="card login" onSubmit={submit}>
        <h1>✉️ Purelymail Panel</h1>
        <input type="password" placeholder="Admin password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        {err && <p className="err">{err}</p>}
        <button disabled={busy || !pw}>{busy ? "…" : "Sign in"}</button>
      </form>
    </main>
  );
}
