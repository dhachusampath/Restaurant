import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectRedis } from './config/redis.js';
import { pool, initDb } from './config/db.js';
import posRoutes from './routes/posRoutes.js';
import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import './workers/orderWorker.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://singular-entremet-d14cb1.netlify.app',
];

const corsOptions: cors.CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-terminal-id'],
  optionsSuccessStatus: 204,
};

// 1. CORS must come BEFORE routes (and before express.json())
app.use(cors(corsOptions));
// Note: If backend/package.json uses Express 5, replace '*' with '/{*splat}'
app.options('*', cors(corsOptions));

// 2. Body parser
app.use(express.json());

// 3. Routes
app.use('/api/auth', authRoutes);
app.use('/api', posRoutes);
app.use('/api/ai', aiRoutes);

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

// 4. Fallback JSON error handler (keeps responses clean after CORS runs)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

async function startServer() {
  try {
    await connectRedis();
    await pool.query('SELECT NOW()');
    console.log('Connected to PostgreSQL successfully');
    await initDb();
    app.listen(PORT, () => {
      console.log(`Production POS server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
