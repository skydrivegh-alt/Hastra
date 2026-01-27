import express from 'express';
import cors from 'cors';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import WebSocket from 'ws';
import http from 'http';
import Stripe from 'stripe';
import twilio from 'twilio';
import sgMail from '@sendgrid/mail';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq, or } from 'drizzle-orm';
import { users, verificationCodes, transfers, recipients, walletTransactions } from './schema';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });
const twilioClient = twilio(process.env.TWILIO_SID!, process.env.TWILIO_AUTH_TOKEN!);
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

app.use(cors());
app.use(express.json());
app.use(passport.initialize());

// Passport strategies
passport.use(new LocalStrategy(
  { usernameField: 'identifier', passwordField: 'password' },
  async (identifier, password, done) => {
    const [user] = await db.select().from(users).where(or(eq(users.email, identifier), eq(users.phone, identifier)));
    if (!user) return done(null, false);
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return done(null, false);
    return done(null, user);
  }
));

passport.use(new JwtStrategy(
  { jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), secretOrKey: process.env.JWT_SECRET! },
  async (payload, done) => {
    const [user] = await db.select().from(users).where(eq(users.id, payload.id));
    if (!user) return done(null, false);
    return done(null, user);
  }
));

// WebSocket connections
const clients = new Map<number, WebSocket>();

wss.on('connection', (ws, req) => {
  // In a real app, you'd authenticate the WebSocket connection
  // For now, just store it
});

// Routes
app.post('/api/auth/register/diaspora', async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  const expires = new Date(Date.now() + 10 * 60 * 1000);

  try {
    await db.insert(users).values({
      email,
      passwordHash: hashedPassword,
      isDiaspora: true
    });

    await db.insert(verificationCodes).values({
      identifier: email,
      code,
      type: 'email',
      expires
    });

    await sgMail.send({
      to: email,
      from: 'noreply@hastrapay.com',
      subject: 'Verify your email',
      text: `Your verification code: ${code}`
    });

    res.json({ message: 'Registration successful, check email for verification code' });
  } catch (error) {
    res.status(400).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/register/local', async (req, res) => {
  const { phone, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  const expires = new Date(Date.now() + 10 * 60 * 1000);

  try {
    await db.insert(users).values({
      phone,
      passwordHash: hashedPassword,
      isDiaspora: false
    });

    await db.insert(verificationCodes).values({
      identifier: phone,
      code,
      type: 'sms',
      expires
    });

    await twilioClient.messages.create({
      body: `Your verification code: ${code}`,
      from: process.env.TWILIO_PHONE!,
      to: `+233${phone.substring(1)}`
    });

    res.json({ message: 'Registration successful, check SMS for verification code' });
  } catch (error) {
    res.status(400).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/verify-email', async (req, res) => {
  const { email, code } = req.body;
  const [verification] = await db.select().from(verificationCodes)
    .where(eq(verificationCodes.identifier, email))
    .where(eq(verificationCodes.code, code))
    .where(eq(verificationCodes.type, 'email'));

  if (!verification || verification.expires < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired code' });
  }

  await db.update(users).set({ verified: true }).where(eq(users.email, email));
  await db.delete(verificationCodes).where(eq(verificationCodes.identifier, email));

  // Create Stripe customer for diaspora users
  const customer = await stripe.customers.create({ email });
  await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.email, email));

  res.json({ message: 'Email verified' });
});

app.post('/api/auth/verify-phone', async (req, res) => {
  const { phone, code } = req.body;
  const [verification] = await db.select().from(verificationCodes)
    .where(eq(verificationCodes.identifier, phone))
    .where(eq(verificationCodes.code, code))
    .where(eq(verificationCodes.type, 'sms'));

  if (!verification || verification.expires < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired code' });
  }

  await db.update(users).set({ verified: true }).where(eq(users.phone, phone));
  await db.delete(verificationCodes).where(eq(verificationCodes.identifier, phone));

  res.json({ message: 'Phone verified' });
});

app.post('/api/auth/login', passport.authenticate('local', { session: false }), (req, res) => {
  const token = jwt.sign({ id: (req.user as any).id }, process.env.JWT_SECRET!);
  res.json({ token });
});

app.get('/api/diaspora/dashboard', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const [userData] = await db.select().from(users).where(eq(users.id, user.id));
  const recentTransfers = await db.select().from(transfers)
    .where(eq(transfers.senderId, user.id))
    .orderBy(transfers.createdAt)
    .limit(5);

  res.json({ balance: userData.balance, recentTransfers });
});

app.post('/api/diaspora/send-money', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const { phone, amount, paymentMethodId } = req.body;
  const fee = 3;
  const rate = 12; // In real app, get from Exchange Rate API
  const ghs = amount * rate;
  const total = (amount + fee) * 100;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      payment_method: paymentMethodId,
      confirm: true,
      customer: user.stripeCustomerId,
    });

    const [recipient] = await db.select().from(users).where(eq(users.phone, phone));
    const status = recipient ? 'completed' : 'pending';

    await db.insert(transfers).values({
      senderId: user.id,
      recipientPhone: phone,
      amountUsd: amount,
      amountGhs: ghs,
      fee,
      status,
      stripePaymentId: paymentIntent.id,
    });

    if (!recipient) {
      await twilioClient.messages.create({
        body: `Daniel sent you ₵${ghs}! Download HastraPay: [link]`,
        from: process.env.TWILIO_PHONE!,
        to: `+233${phone.substring(1)}`
      });
    }

    res.json({ message: 'Transfer initiated', status });
  } catch (error) {
    res.status(400).json({ error: 'Payment failed' });
  }
});

app.get('/api/diaspora/recipients', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const userRecipients = await db.select().from(recipients).where(eq(recipients.userId, user.id));
  res.json(userRecipients);
});

app.post('/api/diaspora/recipients', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const { phone, name } = req.body;
  await db.insert(recipients).values({ userId: user.id, phone, name });
  res.json({ message: 'Recipient added' });
});

app.get('/api/diaspora/transfers', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const userTransfers = await db.select().from(transfers).where(eq(transfers.senderId, user.id));
  res.json(userTransfers);
});

app.get('/api/diaspora/transfer/:id', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const { id } = req.params;
  const [transfer] = await db.select().from(transfers)
    .where(eq(transfers.id, parseInt(id)))
    .where(eq(transfers.senderId, user.id));
  res.json(transfer);
});

app.get('/api/wallet/balance', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const [userData] = await db.select().from(users).where(eq(users.id, user.id));
  res.json({ balance: userData.balance });
});

app.get('/api/wallet/transactions', passport.authenticate('jwt', { session: false }), async (req, res) => {
  const user = req.user as any;
  const transactions = await db.select().from(walletTransactions).where(eq(walletTransactions.userId, user.id));
  res.json(transactions);
});

app.get('/api/admin/pending-transfers', passport.authenticate('jwt', { session: false }), async (req, res) => {
  // In real app, check if user is admin
  const pendingTransfers = await db.select().from(transfers).where(eq(transfers.status, 'pending'));
  res.json(pendingTransfers);
});

app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature']!;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return res.status(400).send('Webhook signature verification failed');
  }

  // Handle webhook events
  res.json({ received: true });
});

app.post('/api/webhooks/paystack', async (req, res) => {
  // Handle Paystack webhooks
  res.json({ received: true });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));