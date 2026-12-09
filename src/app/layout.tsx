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
  title: 'IDENTICARD.ME · Identicard Perú, Comercios y Transporte Verificado',
  description:
    'Activa tu Identicard y encuentra comercios, agencias, destinos y motorizados verificados con atención por WhatsApp y QR.',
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