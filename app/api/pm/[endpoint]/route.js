import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Only these Purelymail endpoints can be called through the panel.
const ALLOWED = new Set([
  "listUser", "createUser", "modifyUser", "deleteUser",
  "listDomains", "addDomain", "deleteDomain", "updateDomainSettings", "getOwnershipCode",
  "listRoutingRules", "createRoutingRule", "deleteRoutingRule",
  "listAppPasswords", "createAppPassword", "deleteAppPassword",
  "checkAccountCredit", "getUserSettings",
]);

export async function POST(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) return Response.json({ type: "error", message: "Unauthorized" }, { status: 401 });

  const { endpoint } = params;
  if (!ALLOWED.has(endpoint))
    return Response.json({ type: "error", message: `Endpoint "${endpoint}" not allowed` }, { status: 400 });

  const key = process.env.PURELYMAIL_API_KEY;
  if (!key) return Response.json({ type: "error", message: "PURELYMAIL_API_KEY not set" }, { status: 500 });

  const body = await req.json().catch(() => ({}));
  try {
    const r = await fetch(`https://purelymail.com/api/v0/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Purelymail-Api-Token": key },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await r.json().catch(() => ({ type: "error", message: `Bad response (${r.status})` }));
    return Response.json(data, { status: data.type === "error" ? 400 : 200 });
  } catch (e) {
    return Response.json({ type: "error", message: e.message }, { status: 502 });
  }
}
