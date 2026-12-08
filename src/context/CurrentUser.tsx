import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getMe } from "../api/client";
import { getUserMessage } from "../api/errors";
import type { CurrentUser } from "../api/types";

interface CurrentUserState {
  user: CurrentUser | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const CurrentUserContext = createContext<CurrentUserState>({
  user: null,
  loading: true,
  error: null,
  reload: async () => {},
});

/**
 * Loads GET /api/user/me once and shares it, so the sidebar, the mode switch,
 * the admin guard and My Account all read the same answer.
 */
export function CurrentUserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const me = await getMe();
      setUser(me);
      setError(null);
    } catch (err) {
      setUser(null);
      setError(getUserMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMe().then(
      (me) => active && (setUser(me), setLoading(false)),
      (err) => active && (setError(getUserMessage(err)), setLoading(false))
    );
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ user, loading, error, reload }), [user, loading, error, reload]);

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCurrentUser = () => useContext(CurrentUserContext);
