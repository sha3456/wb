require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');

const connectDB      = require('./config/db');
const errorHandler   = require('./middleware/errorHandler');

// Route imports
const authRoutes          = require('./routes/auth');
const activityRoutes      = require('./routes/activities');
const participationRoutes = require('./routes/participations');
const certificateRoutes   = require('./routes/certificates');
const statsRoutes         = require('./routes/stats');
const userRoutes          = require('./routes/users');

// Connect to MongoDB
connectDB();
const app = express();
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', message: '🏅 Wasam API is running', timestamp: new Date() })
);

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',           authRoutes);
app.use('/api/activities',     activityRoutes);
app.use('/api/participations', participationRoutes);
app.use('/api/certificates',   certificateRoutes);
app.use('/api/stats',          statsRoutes);
app.use('/api/users',          userRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Wasam API Server listening on PORT ${PORT}!                ║`);
  });
}

module.exports = app;