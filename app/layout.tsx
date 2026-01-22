import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Meme App',
  description: 'Create, post, and upvote memes.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

