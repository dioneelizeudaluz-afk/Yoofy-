import { createContext, useContext, useState, useCallback } from 'react';
import { github } from '../lib/github';
import { session } from '../lib/session';

const GitHubCtx = createContext(null);

export function GitHubProvider(props) {
  const [user, setUser] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const connect = useCallback(async function (token) {
    setConnecting(true);
    setError(null);
    try {
      const u = await github.validateToken(token.trim());
      session.setToken(token.trim());
      setUser(u);
      return true;
    } catch (e) {
      setError(e.message || 'Falha ao conectar');
      session.clear();
      return false;
    } finally { setConnecting(false); }
  }, []);

  const disconnect = useCallback(function () {
    session.clear();
    setUser(null);
    setError(null);
  }, []);

  return (
    <GitHubCtx.Provider value={{ user: user, connecting: connecting, error: error, connect: connect, disconnect: disconnect }}>
      {props.children}
    </GitHubCtx.Provider>
  );
}

export function useGitHub() { return useContext(GitHubCtx); }
