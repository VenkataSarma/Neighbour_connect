#!/usr/bin/env node
/**
 * Promote an EXISTING account to admin.
 *
 *   npm run admin:promote -- someone@example.com
 *
 * This never creates a default admin with a known password, so it is safe to
 * run against production. Register the account normally first, then promote it.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');

const email = (process.argv[2] || '').trim().toLowerCase();

if (!email) {
  console.error('Usage: npm run admin:promote -- <email>');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set. Add it to packages/backend/.env.');
  process.exit(1);
}

(async () => {
  await mongoose.connect(uri);
  const users = mongoose.connection.collection('users');

  const existing = await users.findOne({ email });

  if (!existing) {
    console.error(`No user found with email ${email}. Register the account first.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  await users.updateOne({ email }, { $set: { role: 'admin' } });
  console.log(`OK: ${email} is now an admin. Sign in at the admin app to continue.`);

  await mongoose.disconnect();
})().catch(async (error) => {
  console.error(error);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore
  }
  process.exit(1);
});
