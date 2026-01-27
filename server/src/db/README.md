# HastraPay Database Schema

This directory contains the Drizzle ORM schema definitions and database migrations for the HastraPay application.

## Schema Overview

### Tables

#### 1. `users`
Core user table supporting both diaspora and local users.

- **id**: Primary key (serial)
- **userType**: 'diaspora' or 'local'
- **email**: Unique email (nullable for local users)
- **phone**: Unique phone in format +233XXXXXXXXX (nullable for diaspora)
- **passwordHash**: Bcrypt hashed password
- **name**: User's full name
- **kycStatus**: 'none', 'basic', or 'verified' (default: 'none')
- **createdAt**: Timestamp

#### 2. `wallets`
User wallet for holding funds.

- **id**: Primary key (serial)
- **userId**: Foreign key to users (unique)
- **balance**: Decimal balance (15,2 precision)
- **currency**: 'GHS' for local, 'USD' for diaspora
- **dailyLimit**: Daily transaction limit based on KYC
- **isFrozen**: Boolean flag for frozen accounts
- **updatedAt**: Timestamp

#### 3. `transactions`
All transaction types including diaspora sends, local P2P, airtime, bills, and MoMo transfers.

- **id**: Primary key (serial)
- **type**: Transaction type enum
- **senderId**: Foreign key to users
- **recipientId**: Foreign key to users (nullable)
- **recipientPhone**: Phone number for unregistered recipients
- **amount**: Transaction amount (decimal)
- **currency**: Transaction currency
- **fee**: Transaction fee (decimal)
- **status**: 'pending', 'completed', 'failed', 'refunded'
- **stripePaymentId**: Stripe payment reference
- **paystackReference**: Paystack payment reference
- **metadata**: JSONB for additional data
- **createdAt**: Timestamp
- **completedAt**: Completion timestamp (nullable)

#### 4. `pendingTransfers`
Pending transfers for unregistered recipients (72-hour expiry).

- **id**: Primary key (serial)
- **senderId**: Foreign key to users
- **recipientPhone**: Target recipient phone
- **amountGhs**: Amount in GHS
- **amountUsd**: Amount in USD
- **stripePaymentId**: Stripe payment reference
- **smsSent**: Boolean flag for SMS notification
- **expiresAt**: 72-hour expiry timestamp
- **status**: 'pending', 'claimed', 'expired'
- **createdAt**: Timestamp

## Enums

```typescript
export const userTypeEnum = ['diaspora', 'local'] as const;
export const kycStatusEnum = ['none', 'basic', 'verified'] as const;
export const transactionTypeEnum = ['diaspora_send', 'local_p2p', 'airtime', 'bill', 'momo_out'] as const;
export const transactionStatusEnum = ['pending', 'completed', 'failed', 'refunded'] as const;
export const pendingTransferStatusEnum = ['pending', 'claimed', 'expired'] as const;
```

## Usage

### Database Connection

```typescript
import { db } from './db';

// Use the database instance
const users = await db.select().from(schema.users);
```

### Running Migrations

```bash
# Generate new migration after schema changes
pnpm db:generate

# Apply migrations to database
pnpm db:migrate

# Push schema directly (development)
pnpm db:push

# Open Drizzle Studio
pnpm db:studio
```

### Type Safety

The schema provides full TypeScript types:

```typescript
import type { User, NewUser, Transaction } from './schema';

// Type-safe database operations
const newUser: NewUser = {
  userType: 'diaspora',
  email: 'user@example.com',
  passwordHash: 'hashed_password',
  name: 'John Doe',
  kycStatus: 'none'
};

await db.insert(schema.users).values(newUser);
```

## Relations

The schema includes proper foreign key relationships and Drizzle relations for type-safe queries with joins.

## Constraints

- Email and phone are unique across users
- Each user has exactly one wallet
- Pending transfers expire after 72 hours
- Wallets have configurable daily limits based on KYC status