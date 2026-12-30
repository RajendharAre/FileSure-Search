import { Panel } from "./Panels";

export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <Panel tone="error">
        <h2 className="text-lg font-semibold text-rose-900">Company records could not be loaded</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-rose-800">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
        >
          Try again
        </button>
      </Panel>
    </div>
  );
}
