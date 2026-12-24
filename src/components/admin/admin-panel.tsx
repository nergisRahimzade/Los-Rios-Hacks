import type { ReactNode } from "react";

/** The plain card that every admin page sits on. */
export function AdminPanel({ children }: { children: ReactNode }) {
  return (
    <section className="flex-1 px-3 pt-16 pb-20 sm:px-5">
      <div className="mx-auto max-w-6xl rounded-3xl border-4 border-gold bg-mist p-4 text-night sm:p-8">
        {children}
      </div>
    </section>
  );
}

export function PreviewNotice({ children }: { children: ReactNode }) {
  return (
    <p className="my-4 rounded-xl bg-butter px-4 py-2 text-base">
      <strong>Preview:</strong> {children}
    </p>
  );
}
