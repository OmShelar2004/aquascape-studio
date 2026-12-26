import '@fontsource-variable/hanken-grotesk';
import '@fontsource/marcellus';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Aquascape Studio', template: '%s | Aquascape Studio' },
  description: 'Plan an aquascape in 3D at real centimetre scale before you buy the stone.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
