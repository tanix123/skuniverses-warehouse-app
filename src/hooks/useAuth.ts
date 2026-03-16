import {useState, useEffect, useCallback} from 'react';
import {tokenStorage} from '../storage/tokenStorage';
import {authApi} from '../api/auth';

export function useAuth() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const loggedIn = await authApi.isLoggedIn();
    setIsLoggedIn(loggedIn);
    setLoading(false);
  };

  const login = useCallback(
    async (account: string, password: string, remember: boolean) => {
      await authApi.login(account, password);
      if (remember) {
        await tokenStorage.saveCredentials(account, password);
      }
      setIsLoggedIn(true);
    },
    [],
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setIsLoggedIn(false);
  }, []);

  return {isLoggedIn, loading, login, logout};
}
