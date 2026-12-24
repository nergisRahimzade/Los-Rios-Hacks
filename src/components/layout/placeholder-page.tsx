type PlaceholderPageProps = {
  title: string;
  children: React.ReactNode;
};

/** Stand-in for pages whose real content lands in a later task. */
export function PlaceholderPage({ title, children }: PlaceholderPageProps) {
  return (
    <section className="mx-auto w-full max-w-6xl flex-1 px-5 py-24">
      <h1 className="font-display text-5xl font-black text-butter">{title}</h1>
      <p className="mt-4 max-w-prose">{children}</p>
    </section>
  );
}
