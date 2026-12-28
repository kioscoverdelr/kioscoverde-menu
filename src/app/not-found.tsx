import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold text-brand-text">Error 404</p>
      <h1 className="text-2xl font-extrabold">No encontramos esa página</h1>
      <Link href="/" className="flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-ink hover:bg-brand-hover">
        Ir al menú
      </Link>
    </main>
  );
}
