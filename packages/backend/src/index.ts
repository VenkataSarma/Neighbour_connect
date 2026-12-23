import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';

import { connectDB } from './config/database';
import { initializeSocket } from './socket';
import { seedCategories } from './utils/seedData';
import { errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimits';

import authRoutes from './routes/auth.routes';
import profileRoutes from './routes/profile.routes';
import activityRoutes from './routes/activity.routes';
import categoryRoutes from './routes/category.routes';
import connectionRoutes from './routes/connection.routes';
import messageRoutes from './routes/message.routes';
import notificationRoutes from './routes/notification.routes';
import peopleRoutes from './routes/people.routes';
import reportRoutes from './routes/report.routes';
import contactRoutes from './routes/contact.routes';
import geoRoutes from './routes/geo.routes';
import adminRoutes from './routes/admin.routes';

const app = express();
const server = http.createServer(app);

// Render/Netlify sit behind a reverse proxy; trust the first proxy hop so
// rate limiting and logging see the real client IP.
app.set('trust proxy', 1);

const parseOrigins = (value: string | undefined, fallback: string): string[] =>
  (value || fallback)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins = [
  ...parseOrigins(process.env.CLIENT_URL, 'http://localhost:5173'),
  ...parseOrigins(process.env.ADMIN_URL, 'http://localhost:5174'),
];

app.use(cors({
  origin: (origin, callback) => {
    const normalized = origin?.replace(/\/+$/, '');
    if (!normalized || allowedOrigins.includes(normalized)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(mongoSanitize());

app.use('/api', apiLimiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/connections', connectionRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/people', peopleRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/contact', contactRoutes);
app.use('/api/v1/geo', geoRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(errorHandler);

export const io = initializeSocket(server);

const PORT = parseInt(process.env.PORT || '5000', 10);

const startServer = async () => {
  try {
    await connectDB();
    await seedCategories();
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  server.close(() => process.exit(1));
});

export default app;
