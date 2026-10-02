import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api, setUnauthorizedHandler, startAuthEpoch, type User } from "../api";

type AuthValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const authChanged = useRef(false);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    api<User>("GET", "/auth/me")
      .then(
        (me) => {
          if (!authChanged.current) setUser(me);
        },
        () => {
          if (!authChanged.current) setUser(null);
        },
      )
      .finally(() => setLoading(false));
  }, []);

  function changeUser(next: User | null) {
    authChanged.current = true;
    startAuthEpoch();
    setUser(next);
  }

  const value: AuthValue = {
    user,
    loading,
    login: async (username, password) =>
      changeUser(
        await api<User>("POST", "/auth/login", { username, password }),
      ),
    register: async (username, password) =>
      changeUser(
        await api<User>("POST", "/auth/register", { username, password }),
      ),
    logout: async () => {
      await api("POST", "/auth/logout");
      changeUser(null);
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
