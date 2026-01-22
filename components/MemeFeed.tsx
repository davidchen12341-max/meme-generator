'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { id } from '@instantdb/react'
import { db } from '@/db/instant'

type Meme = {
  id: string
  title?: string
  imageData: string
  createdBy: string
  createdAt: number
}

type Upvote = {
  id: string
  memeId: string
  userId: string
  createdAt: number
}

export default function MemeFeed() {
  const { user } = db.useAuth()
  const { isLoading, error, data } = db.useQuery({
    memes: {},
    upvotes: {},
  })

  const [busyMemeId, setBusyMemeId] = useState<string | null>(null)
  const [openMeme, setOpenMeme] = useState<Meme | null>(null)

  const memes = (data?.memes || []) as Meme[]
  const upvotes = (data?.upvotes || []) as Upvote[]

  const sortedMemes = useMemo(() => {
    return [...memes].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }, [memes])

  const upvoteCountByMemeId = useMemo(() => {
    const m = new Map<string, number>()
    for (const u of upvotes) m.set(u.memeId, (m.get(u.memeId) || 0) + 1)
    return m
  }, [upvotes])

  const myUpvoteByMemeId = useMemo(() => {
    const m = new Map<string, Upvote>()
    if (!user) return m
    for (const u of upvotes) {
      if (u.userId === user.id) m.set(u.memeId, u)
    }
    return m
  }, [upvotes, user])

  const toggleUpvote = async (memeId: string) => {
    if (!user) return
    setBusyMemeId(memeId)
    try {
      const existing = myUpvoteByMemeId.get(memeId)
      if (existing) {
        await db.transact([(db as any).tx.upvotes[existing.id].delete()])
      } else {
        await db.transact([
          (db as any).tx.upvotes[id()].update({
            memeId,
            userId: user.id,
            createdAt: Date.now(),
          }),
        ])
      }
    } finally {
      setBusyMemeId(null)
    }
  }

  const closeLightbox = () => setOpenMeme(null)

  useEffect(() => {
    const onKeyDown = (evt: KeyboardEvent) => {
      if (evt.key === 'Escape') {
        closeLightbox()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (isLoading) return <div className="placeholder">Loading feed…</div>
  if (error) return <div className="placeholder">Failed to load feed.</div>

  if (sortedMemes.length === 0) {
    return <div className="placeholder">No memes yet. Post one from the Create tab.</div>
  }

  return (
    <div className="feed">
      {sortedMemes.map((m) => {
        const count = upvoteCountByMemeId.get(m.id) || 0
        const hasUpvoted = myUpvoteByMemeId.has(m.id)
        const canVote = !!user
        const busy = busyMemeId === m.id

        return (
          <div key={m.id} className="meme-card">
            <img
              className="meme-img"
              src={m.imageData}
              alt={m.title || 'Meme'}
              role="button"
              tabIndex={0}
              onClick={() => setOpenMeme(m)}
              onKeyDown={(evt) => {
                if (evt.key === 'Enter' || evt.key === ' ') {
                  evt.preventDefault()
                  setOpenMeme(m)
                }
              }}
            />
            <div className="meme-meta">
              <div className="meme-title">{m.title || 'Untitled'}</div>
              <div className="meme-subtitle">{new Date(m.createdAt).toLocaleString()}</div>
            </div>
            <div className="meme-actions">
              <button
                type="button"
                className={`upvote-btn ${hasUpvoted ? 'active' : ''}`}
                onClick={() => toggleUpvote(m.id)}
                disabled={!canVote || busy}
                aria-pressed={hasUpvoted}
              >
                Upvote ({count})
              </button>
              {!user ? <div className="meme-hint">Sign in to vote</div> : null}
            </div>
          </div>
        )
      })}
      {openMeme ? (
        <div className="meme-lightbox" role="dialog" aria-modal="true" aria-label="Full size meme" onClick={closeLightbox}>
          <div
            className="meme-lightbox-content"
            onClick={(evt) => {
              evt.stopPropagation()
            }}
          >
            <button type="button" className="lightbox-close" onClick={closeLightbox} aria-label="Close full screen view">
              ×
            </button>
            <img className="meme-lightbox-img" src={openMeme.imageData} alt={openMeme.title || 'Meme'} />
            <div className="lightbox-caption">
              <div className="meme-title">{openMeme.title || 'Untitled'}</div>
              <div className="meme-subtitle">{new Date(openMeme.createdAt).toLocaleString()}</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

