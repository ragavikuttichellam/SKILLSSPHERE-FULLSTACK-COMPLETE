import { io } from 'socket.io-client';
import api, { getAccessToken, setAccessToken } from './axios';

let socket = null;

/**
 * Returns the current in-memory access token, minting one via the refresh
 * endpoint if none is set yet. This gap matters specifically on a fresh
 * page load: the session is restored from the httpOnly cookie (via
 * fetchMe → GET /auth/me), which never populates the in-memory token the
 * way login/refresh do — so without this, the socket handshake would have
 * nothing to send even though the user is fully logged in.
 */
async function ensureAccessToken() {
  const existing = getAccessToken();
  if (existing) return existing;

  const { data } = await api.post('/auth/refresh');
  const token = data.data.accessToken;
  setAccessToken(token);
  return token;
}

/**
 * Connects (or returns the existing) singleton socket. Safe to call
 * multiple times — subsequent calls are no-ops if already connected.
 */
export async function connectSocket() {
  if (socket?.connected) return socket;

  await ensureAccessToken();

  if (!socket) {
    socket = io(import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/v1\/?$/, '') : '/', {
      path: '/socket.io',
      withCredentials: true,
      // A function (not a static object) so socket.io re-reads it on every
      // reconnection attempt, picking up a freshly-refreshed token instead
      // of retrying forever with the one that just got rejected.
      auth: (cb) => cb({ token: getAccessToken() }),
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    socket.on('connect_error', async (err) => {
      // The access token most likely expired between connects — mint a
      // fresh one so socket.io's built-in reconnection loop has something
      // valid to present next attempt. If refresh itself fails, the user's
      // session is genuinely over; the REST layer already handles routing
      // them to /login on that path, so we just let reconnection lapse.
      if (/token|auth/i.test(err.message || '')) {
        setAccessToken(null);
        try {
          await ensureAccessToken();
        } catch {
          socket.disconnect();
        }
      }
    });
  } else {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function getSocket() {
  return socket;
}