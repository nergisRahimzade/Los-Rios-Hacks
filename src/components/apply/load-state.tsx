import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Shown until the application has loaded, or when it couldn't. */
export function LoadState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (failed) {
    return (
      <div role="alert" className="text-lg">
        <p>We couldn’t open your application. Check your connection and try again.</p>
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  return (
    <p role="status" className="flex items-center gap-3 text-lg">
      <Spinner /> Opening your application…
    </p>
  );
}
