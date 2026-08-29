import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'AgencyVibes · Método Definitivo',
  description: 'Dashboard de estrategia de contenido con el Método Definitivo',
};

const NAV = [
  { href: '/', label: 'Marcas' },
  { href: '/settings/ai', label: 'Configuración de IA' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6">
          <header className="flex items-center justify-between border-b border-slate-800 py-5">
            <Link href="/" className="text-lg font-semibold">
              AgencyVibes
            </Link>
            <nav className="flex gap-4 text-sm text-slate-400">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="hover:text-slate-100">
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>
          <main className="flex-1 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
