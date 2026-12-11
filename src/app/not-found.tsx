import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark className="h-16 w-16" />
      <h1 className="font-display text-3xl font-bold tracking-widest text-ivory">Casilla vacía</h1>
      <p className="text-sm text-ivory/55">La página que buscas no existe en este reino.</p>
      <Link
        href="/"
        className="focus-ring rounded-xl border border-gold/40 px-5 py-2.5 text-sm text-gold-light transition hover:bg-gold/10"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
