"use client";
import { useEffect, useState, useCallback } from "react";
import { signOut } from "next-auth/react";

async function pm(endpoint, body = {}) {
  const r = await fetch(`/api/pm/${endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.type === "error") throw new Error(j.message || `Request failed (${r.status})`);
  return j.result ?? j;
}

function useApi(endpoint, body = {}) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try { setData(await pm(endpoint, body)); } catch (e) { setErr(e.message); }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);
  useEffect(() => { load(); }, [load]);
  return { data, err, loading, reload: load };
}

const name = (u) => (typeof u === "string" ? u : u.userName || u.name || "");
const genPw = () => {
  const a = new Uint32Array(16); crypto.getRandomValues(a);
  const c = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_!";
  return [...a].map((n) => c[n % c.length]).join("");
};

function State({ api }) {
  if (api.err) return <p className="err">{api.err}</p>;
  if (api.loading && !api.data) return <p className="mut">Loading…</p>;
  return null;
}

/* ---------- Overview ---------- */
function Overview() {
  const credit = useApi("checkAccountCredit");
  const users = useApi("listUser");
  const domains = useApi("listDomains");
  const rules = useApi("listRoutingRules");
  const c = credit.data?.credit;
  return (
    <div className="stats">
      <div className="card stat"><span className="mut">Account credit</span><b>{c != null ? `$${Number(c).toFixed(2)}` : "—"}</b></div>
      <div className="card stat"><span className="mut">Users</span><b>{users.data?.users?.length ?? "—"}</b></div>
      <div className="card stat"><span className="mut">Domains</span><b>{domains.data?.domains?.length ?? "—"}</b></div>
      <div className="card stat"><span className="mut">Routing rules</span><b>{rules.data?.rules?.length ?? "—"}</b></div>
      {[credit, users, domains, rules].map((a, i) => a.err && <p key={i} className="err">{a.err}</p>)}
    </div>
  );
}

/* ---------- Users ---------- */
function Users({ say }) {
  const users = useApi("listUser");
  const domains = useApi("listDomains");
  const [f, setF] = useState({ userName: "", domainName: "", password: "" });
  const dl = domains.data?.domains || [];

  const run = async (fn, msg) => {
    try { await fn(); say(msg); users.reload(); } catch (e) { say(e.message); }
  };

  return (
    <>
      <div className="card">
        <h2>Create user</h2>
        <div className="row">
          <input placeholder="username" value={f.userName} onChange={(e) => setF({ ...f, userName: e.target.value })} />
          <select value={f.domainName} onChange={(e) => setF({ ...f, domainName: e.target.value })}>
            <option value="">domain…</option>
            {dl.map((d) => <option key={d.name}>{d.name}</option>)}
          </select>
          <input placeholder="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <button className="ghost" onClick={() => setF({ ...f, password: genPw() })}>Generate</button>
          <button disabled={!f.userName || !f.domainName || !f.password}
            onClick={() => run(async () => { await pm("createUser", { ...f, enablePasswordReset: false, enableSearchIndexing: true, sendWelcomeEmail: false }); setF({ userName: "", domainName: "", password: "" }); }, "User created")}>
            Create
          </button>
        </div>
      </div>
      <div className="card">
        <h2>Users</h2>
        <State api={users} />
        <table>
          <tbody>
            {(users.data?.users || []).map((u) => {
              const n = name(u);
              return (
                <tr key={n}>
                  <td>{n}</td>
                  <td className="right">
                    <button className="ghost" onClick={() => {
                      const p = prompt(`New password for ${n}`, genPw());
                      if (p) run(() => pm("modifyUser", { userName: n, newPassword: p }), "Password changed");
                    }}>Password</button>{" "}
                    <button className="danger" onClick={() => {
                      if (confirm(`Delete ${n}? This removes the mailbox.`)) run(() => pm("deleteUser", { userName: n }), "User deleted");
                    }}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- Domains ---------- */
function Domains({ say }) {
  const domains = useApi("listDomains");
  const [d, setD] = useState("");
  const [code, setCode] = useState("");
  const run = async (fn, msg) => { try { await fn(); say(msg); domains.reload(); } catch (e) { say(e.message); } };
  const ok = (v) => <span className={`pill ${v ? "ok" : "bad"}`}>{v ? "ok" : "fix"}</span>;

  return (
    <>
      <div className="card">
        <h2>Add domain</h2>
        <div className="row">
          <input placeholder="example.com" value={d} onChange={(e) => setD(e.target.value)} />
          <button disabled={!d} onClick={() => run(async () => { await pm("addDomain", { domainName: d }); setD(""); }, "Domain added")}>Add</button>
          <button className="ghost" onClick={async () => { try { const r = await pm("getOwnershipCode"); setCode(r.code || JSON.stringify(r)); } catch (e) { say(e.message); } }}>Ownership code</button>
        </div>
        {code && <p>TXT record value: <code>{code}</code></p>}
      </div>
      <div className="card">
        <h2>Domains</h2>
        <State api={domains} />
        <table>
          <thead><tr><th>Domain</th><th>MX</th><th>SPF</th><th>DKIM</th><th>DMARC</th><th /></tr></thead>
          <tbody>
            {(domains.data?.domains || []).map((x) => {
              const s = x.dnsSummary || {};
              return (
                <tr key={x.name}>
                  <td>{x.name}</td>
                  <td>{ok(s.passesMx)}</td><td>{ok(s.passesSpf)}</td><td>{ok(s.passesDkim)}</td><td>{ok(s.passesDmarc)}</td>
                  <td className="right">
                    <button className="ghost" onClick={() => run(() => pm("updateDomainSettings", { name: x.name, recheckDns: true }), "DNS re-checked")}>Recheck</button>{" "}
                    <button className="danger" onClick={() => { if (confirm(`Delete ${x.name}?`)) run(() => pm("deleteDomain", { name: x.name }), "Domain deleted"); }}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- Routing ---------- */
function Routing({ say }) {
  const rules = useApi("listRoutingRules");
  const domains = useApi("listDomains");
  const [f, setF] = useState({ domainName: "", prefix: "", targets: "", catchall: false });
  const run = async (fn, msg) => { try { await fn(); say(msg); rules.reload(); } catch (e) { say(e.message); } };

  return (
    <>
      <div className="card">
        <h2>Create routing rule</h2>
        <div className="row">
          <select value={f.domainName} onChange={(e) => setF({ ...f, domainName: e.target.value })}>
            <option value="">domain…</option>
            {(domains.data?.domains || []).map((d) => <option key={d.name}>{d.name}</option>)}
          </select>
          <input placeholder={f.catchall ? "(catch-all)" : "address prefix, e.g. hello"} disabled={f.catchall} value={f.prefix} onChange={(e) => setF({ ...f, prefix: e.target.value })} />
          <input placeholder="forward to (comma separated)" value={f.targets} onChange={(e) => setF({ ...f, targets: e.target.value })} />
          <label className="row"><input type="checkbox" checked={f.catchall} onChange={(e) => setF({ ...f, catchall: e.target.checked })} style={{ flex: "0 0 auto" }} /> catch-all</label>
          <button disabled={!f.domainName || !f.targets}
            onClick={() => run(async () => {
              await pm("createRoutingRule", {
                domainName: f.domainName, prefix: f.catchall ? "" : f.prefix,
                catchall: f.catchall,
                targetAddresses: f.targets.split(",").map((s) => s.trim()).filter(Boolean),
              });
              setF({ domainName: "", prefix: "", targets: "", catchall: false });
            }, "Rule created")}>Create</button>
        </div>
      </div>
      <div className="card">
        <h2>Routing rules</h2>
        <State api={rules} />
        <table>
          <tbody>
            {(rules.data?.rules || []).map((r) => (
              <tr key={r.id}>
                <td>{r.catchall ? "*" : r.prefix}@{r.domainName}</td>
                <td className="mut">→ {(r.targetAddresses || []).join(", ")}</td>
                <td className="right"><button className="danger" onClick={() => { if (confirm("Delete this rule?")) run(() => pm("deleteRoutingRule", { routingRuleId: r.id }), "Rule deleted"); }}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- Raw API console ---------- */
function Console() {
  const [ep, setEp] = useState("listUser");
  const [body, setBody] = useState("{}");
  const [out, setOut] = useState("");
  const eps = ["listUser", "createUser", "modifyUser", "deleteUser", "listDomains", "addDomain", "deleteDomain", "updateDomainSettings", "getOwnershipCode", "listRoutingRules", "createRoutingRule", "deleteRoutingRule", "listAppPasswords", "createAppPassword", "deleteAppPassword", "checkAccountCredit"];
  return (
    <div className="card">
      <h2>API console</h2>
      <div className="row" style={{ marginBottom: 8 }}>
        <select value={ep} onChange={(e) => setEp(e.target.value)}>{eps.map((x) => <option key={x}>{x}</option>)}</select>
        <button onClick={async () => { try { setOut(JSON.stringify(await pm(ep, JSON.parse(body || "{}")), null, 2)); } catch (e) { setOut(e.message); } }}>Send</button>
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} spellCheck={false} />
      {out && <pre style={{ marginTop: 8 }}>{out}</pre>}
    </div>
  );
}

const TABS = { Overview, Users, Domains, Routing, Console };

export default function Page() {
  const [tab, setTab] = useState("Overview");
  const [toast, setToast] = useState("");
  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 3000); };
  const Tab = TABS[tab];
  return (
    <div className="shell">
      <div className="top">
        <h1>✉️ Purelymail Panel</h1>
        <button className="ghost" onClick={() => signOut({ callbackUrl: "/login" })}>Sign out</button>
      </div>
      <div className="tabs">
        {Object.keys(TABS).map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <Tab say={say} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
