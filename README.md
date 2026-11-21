# Purelymail Panel

Self-hosted admin UI for Purelymail (users, domains, routing rules, raw API console).

## Env vars
| Var | Used for |
|---|---|
| `ADMIN_PASSWORD` | login password |
| `PURELYMAIL_API_KEY` | Purelymail API token (server-side only, never sent to the browser) |
| `NEXTAUTH_URL` | your deployed URL |
| `NEXTAUTH_SECRET` | signs the session cookie |
| `JWT_SECRET` | not used — can be removed |

## Run
```
npm install
cp .env.example .env.local   # fill in
npm run dev
```
Deploy to Vercel as-is (the vars you already added are all it needs).
