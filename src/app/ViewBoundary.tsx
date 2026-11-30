import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "../ui/Button";
import { Panel } from "../ui/Panel";

type Props = { children: ReactNode; onReload?: () => void };
type State = { error: Error | null };

/**
 * Wraps one view, so a response the view cannot handle shows a message instead of blanking the page.
 * The shell keys it by view: moving to another view in the sidebar starts clean.
 */
export class ViewBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("mergewise view error", error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <Panel className="grid max-w-[720px] gap-3 px-6 py-5" role="alert">
        <h1 className="text-[22px] font-[720] tracking-[-0.025em]">This view hit an unexpected response</h1>
        <p className="text-ink-2">
          The service answered with something this dashboard version does not understand. Reload to try again; if it
          keeps happening, the dashboard and the service may be on different API versions.
        </p>
        <div>
          <Button variant="primary" onClick={this.props.onReload ?? (() => location.reload())}>
            Reload
          </Button>
        </div>
        <details className="text-[13px] text-ink-2">
          <summary className="cursor-pointer">Error details</summary>
          <pre className="mt-2 overflow-x-auto rounded-control bg-sunk px-3 py-2 font-mono text-[12.5px] whitespace-pre-wrap">
            {error.name}: {error.message}
          </pre>
        </details>
      </Panel>
    );
  }
}
