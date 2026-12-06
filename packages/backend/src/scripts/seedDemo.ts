import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/database';
import { seedDemoData } from '../utils/seedData';

/**
 * Explicitly seed the demo dataset (sample users, profiles and activities).
 *
 * This is intentionally NOT run on server boot. The production database must
 * only contain real user activity, so seeding fake data is a deliberate,
 * manual step used for local development and demos.
 */
const run = async (): Promise<void> => {
  if (process.env.NODE_ENV === 'production' && process.env.CONFIRM_SEED_DEMO !== 'true') {
    console.error(
      'Refusing to seed demo data with NODE_ENV=production.\n' +
        'Set CONFIRM_SEED_DEMO=true if you are absolutely sure this is intentional.'
    );
    process.exit(1);
  }

  try {
    await connectDB();
    await seedDemoData();
    console.log('✅ Demo data seed complete.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to seed demo data:', error);
    await mongoose.disconnect().catch(() => undefined);
    process.exit(1);
  }
};

void run();
