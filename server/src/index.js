import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { startHealthMonitor } from './services/healthMonitor.js';
import { logEvent } from './utils/logger.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/incidentpulse';

async function startServer() {
  try {
    await connectDB(MONGODB_URI);
    logEvent({ event: 'mongodb_connected' });

    const app = createApp();
    const stopHealthMonitor = startHealthMonitor();
    const server = app.listen(PORT, () => {
      logEvent({ event: 'http_server_started', port: PORT });
    });
    const shutdown = () => {
      void stopHealthMonitor();
      server.close(async () => {
        await stopHealthMonitor();
        await disconnectDB();
        process.exit(0);
      });
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (err) {
    logEvent({ event: 'server_start_failed', level: 'error', errorName: err.name || 'Error' });
    process.exit(1);
  }
}

startServer();
