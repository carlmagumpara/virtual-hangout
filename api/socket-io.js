import { createGameServer } from '../backend/src/createServer.js';

const { server, dispose } = createGameServer();

process.on('SIGTERM', () => {
  dispose();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
});

export default server;
