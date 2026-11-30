import { useCallback, useReducer, useRef, useState } from "react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiProvider, useApi } from "../api/ApiProvider";
import { clearAuth, loadAuth, saveAuth, type Auth } from "../api/auth";
import { ApiError } from "../api/client";
import { useEvents } from "../api/useEvents";
import type { View } from "../lib/route";
import { useHashRoute } from "../lib/useHashRoute";
import { useShortcuts } from "../lib/useShortcuts";
import { useTheme } from "../lib/theme";
import { Note } from "../ui/Note";
import { ConnectionsView } from "../features/connections/ConnectionsView";
import { LessonsView } from "../features/lessons/LessonsView";
import { OverviewView } from "../features/overview/OverviewView";
import { QueueView } from "../features/queue/QueueView";
import { ReviewsView } from "../features/reviews/ReviewsView";
import { SettingsView } from "../features/settings/SettingsView";
import { authReducer, connectionBanner } from "./shellModel";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { Sidebar } from "./Sidebar";
import { TokenGate } from "./TokenGate";
import { useServiceState } from "./useService";
import { ViewBoundary } from "./ViewBoundary";

const is401 = (e: unknown) => e instanceof ApiError && e.status === 401;

export function App() {
  const [s, dispatch] = useReducer(authReducer, undefined, () => ({ auth: loadAuth(localStorage), message: null }));
  const [theme, setTheme] = useTheme();

  const onUnauthorized = useCallback(() => {
    clearAuth(localStorage);
    dispatch({ type: "unauthorized" });
  }, []);
  const forget = useCallback(() => {
    clearAuth(localStorage);
    dispatch({ type: "forget" });
  }, []);
  const onSaved = useCallback((auth: Auth) => {
    saveAuth(localStorage, auth);
    dispatch({ type: "saved", auth });
  }, []);

  const unauthorizedRef = useRef(onUnauthorized);
  unauthorizedRef.current = onUnauthorized;
  const [qc] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: (e) => is401(e) && unauthorizedRef.current() }),
        mutationCache: new MutationCache({ onError: (e) => is401(e) && unauthorizedRef.current() }),
        defaultOptions: {
          queries: { retry: (n, e) => !is401(e) && !(e instanceof ApiError && e.status === 404) && n < 2 },
        },
      }),
  );

  if (!s.auth) return <TokenGate message={s.message} onSaved={onSaved} />;
  return (
    <QueryClientProvider client={qc}>
      <ApiProvider
        key={`${s.auth.baseUrl}|${s.auth.token}`}
        auth={s.auth}
        forget={() => {
          qc.clear();
          forget();
        }}
        onUnauthorized={() => {
          qc.clear();
          onUnauthorized();
        }}
        theme={theme}
        setTheme={setTheme}
      >
        <Shell />
      </ApiProvider>
    </QueryClientProvider>
  );
}

const VIEWS: Record<View, () => React.JSX.Element> = {
  overview: OverviewView,
  queue: QueueView,
  reviews: ReviewsView,
  connections: ConnectionsView,
  lessons: LessonsView,
  settings: SettingsView,
};

function Shell() {
  const { auth, onUnauthorized } = useApi();
  const route = useHashRoute();
  const [help, setHelp] = useState(false);
  const state = useServiceState();
  const live = useEvents(auth, onUnauthorized);
  useShortcuts(
    useCallback((v: View) => {
      location.hash = v;
    }, []),
    useCallback(() => setHelp(true), []),
  );
  const banner = connectionBanner(state.error, auth.baseUrl);
  const Current = VIEWS[route.view];
  return (
    <div className="grid min-h-screen grid-cols-[232px_minmax(0,1fr)] max-[760px]:grid-cols-[minmax(0,1fr)]">
      <Sidebar view={route.view} state={state.data} live={live} />
      <main className="w-full max-w-[1180px] px-[clamp(16px,4vw,48px)] pt-7 pb-16 max-[760px]:px-4 max-[760px]:pt-5">
        {banner && (
          <div className="mb-4">
            <Note tone="red" role="alert">
              {banner}
            </Note>
          </div>
        )}
        <ViewBoundary key={route.view}>
          <Current />
        </ViewBoundary>
      </main>
      <ShortcutsDialog open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
