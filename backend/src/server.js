import app from './app.js';
import { testConnection } from './config/db.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  console.log('[Server] Starting Interactive E-Learning Platform Backend...');
  
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('[Server] Warning: Database connection failed. Verify MySQL service and .env configuration.');
  }

  app.listen(PORT, () => {
    console.log(`[Server] REST API successfully running at http://localhost:${PORT}`);
    console.log(`[Server] Health check endpoint: http://localhost:${PORT}/api/health`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
