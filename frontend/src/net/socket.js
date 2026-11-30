import { io } from 'socket.io-client';
import { EVENTS } from '../../../shared/constants.js';

const prod = Boolean(import.meta.env.PROD);
const url = import.meta.env.VITE_SOCKET_URL || (prod ? window.location.origin : 'http://localhost:3001');
const path = import.meta.env.VITE_SOCKET_PATH || (prod ? '/api/socket-io/socket.io' : '/socket.io');

export const socket = io(url, {
  path,
  transports: prod ? ['websocket'] : undefined,
  autoConnect: false,
  reconnection: true,
  reconnectionDelay: 600,
  reconnectionDelayMax: 5000,
  timeout: 10000
});

export { EVENTS };
