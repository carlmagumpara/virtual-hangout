import { useCallback, useEffect, useState } from 'react';
import { socket } from '../net/socket.js';

export function useSocket() {
  const [status, setStatus] = useState('offline');

  useEffect(() => {
    const onConnect = () => setStatus('online');
    const onDisconnect = (reason) => {
      setStatus(reason === 'io client disconnect' ? 'offline' : 'reconnecting');
    };
    const onError = () => setStatus('reconnecting');
    const onAttempt = () => setStatus('reconnecting');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    socket.io.on('reconnect_attempt', onAttempt);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      socket.io.off('reconnect_attempt', onAttempt);
    };
  }, []);

  const connect = useCallback(() => {
    if (!socket.connected) socket.connect();
  }, []);

  const disconnect = useCallback(() => {
    if (socket.connected) socket.disconnect();
  }, []);

  return { socket, status, connect, disconnect };
}
