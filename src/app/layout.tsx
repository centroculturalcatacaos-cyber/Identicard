import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/Navbar';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: 'IDENTICARD.ME · Identicard Perú, Transporte Verificado y Pozo 8:00 PM',
  description:
    'Activa tu Identicard, encuentra comercios, agencias y motorizados verificados por QR, y participa en el Pozo Diario de las 8:00 PM.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased overflow-x-hidden bg-[#FAF8F5] text-slate-900`}
      >
        <Navbar />
        {children}
      </body>
    </html>
  );
}