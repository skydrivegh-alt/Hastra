# HastraPay

A remittance and local wallet application for Ghana.

## Dev Server Ports

| Service | Port | Command |
|---------|------|---------|
| Backend (Node/Express) | 5001 | `cd server && pnpm dev` |
| Frontend (Vite/React) | 5173 | `cd client && pnpm dev` |

### Starting Development Servers

**Option A: Start both at once (from root)**
```bash
pnpm dev
```

**Option B: Start separately (recommended for debugging)**
```bash
# Terminal 1 - Backend
cd server && pnpm dev

# Terminal 2 - Frontend  
cd client && pnpm dev
```

### Troubleshooting: EADDRINUSE on port 5001

If you see this error:
```
Error: listen EADDRINUSE: address already in use :::5001
```

Another Node process is already using port 5001. Fix it:

```bash
# Find what's using port 5001
lsof -i :5001

# Kill the process (replace <PID> with actual PID from lsof)
kill -9 <PID>

# Then restart the backend
cd server && pnpm dev
```

**Prevention:** Only run ONE backend dev server at a time. Don't run `pnpm dev` from root AND `cd server && pnpm dev` simultaneously.

## Tech Stack

- **Frontend:** React 19, Vite, TailwindCSS, Wouter
- **Backend:** Node.js, Express, TypeScript, Drizzle ORM
- **Database:** PostgreSQL
- **Payments:** Stripe (diaspora), Paystack (local MoMo)

## Environment Setup

Copy the example env file and fill in your values:
```bash
cp server/ENV_EXAMPLE.txt server/.env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens
- `STRIPE_SECRET_KEY` - Stripe API key (optional for dev)
- `PAYSTACK_SECRET_KEY` - Paystack API key (optional for dev)
