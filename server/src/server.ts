import app from './app';
import { connectDB } from './config/db';
import { config } from './config/env';

const startServer = async () => {
  try {
    await connectDB();
    const server = app.listen(config.port, () => {
      console.log(`=======================================================`);
      console.log(` Sadat Academy — Graduates Affairs Digital Platform API`);
      console.log(` Server running on port: ${config.port} (${config.env})`);
      console.log(` Health check: http://localhost:${config.port}/api/health`);
      console.log(` Public Verification: http://localhost:${config.port}/api/verification/public/:serialNumber`);
      console.log(`=======================================================`);
    });

    const shutdown = async () => {
      console.log('Shutting down server gracefully...');
      server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();

