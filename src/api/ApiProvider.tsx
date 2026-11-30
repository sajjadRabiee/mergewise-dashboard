import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Auth } from "./auth";
import { createApi, type Api } from "./client";
import type { ThemeChoice } from "../lib/theme";

type Ctx = {
  api: Api;
  auth: Auth;
  forget: () => void;
  onUnauthorized: () => void;
  theme: ThemeChoice;
  setTheme: (t: ThemeChoice) => void;
};

const ApiContext = createContext<Ctx | null>(null);

export function ApiProvider({ children, ...value }: Omit<Ctx, "api"> & { children: ReactNode }) {
  const { auth, forget, onUnauthorized, theme, setTheme } = value;
  const api = useMemo(() => createApi(auth), [auth]);
  const ctx = useMemo(
    () => ({ api, auth, forget, onUnauthorized, theme, setTheme }),
    [api, auth, forget, onUnauthorized, theme, setTheme],
  );
  return <ApiContext.Provider value={ctx}>{children}</ApiContext.Provider>;
}

export function useApi(): Ctx {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error("useApi outside ApiProvider");
  return ctx;
}
