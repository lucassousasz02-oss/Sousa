import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Video SaaS Platform',
  description: 'Plataforma de geração automatizada de vídeos com monetização real',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
