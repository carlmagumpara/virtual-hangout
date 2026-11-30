import { createGameServer } from './src/createServer.js';

const { server, dispose } = createGameServer();
const port = Number(process.env.PORT || 3001);

server.listen(port, () => {
  console.log(`Virtual Hangout server listening on http://localhost:${port}`);
});

process.on('SIGTERM', () => {
  dispose();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
});
