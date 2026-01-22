'use client'

import React, { useMemo, useState } from 'react'
import { id } from '@instantdb/react'
import { db } from '@/db/instant'
import CanvasPreview, { type TextItem } from './CanvasPreview'
import ImageUpload from './ImageUpload'
import TextControls from './TextControls'

type Point01 = { x: number; y: number }

const createTextItem = (label: string, index = 0): TextItem => ({
  id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  text: '',
  label,
  index,
})

export default function MemeGenerator() {
  const initialTexts = useMemo(() => [createTextItem('Text 1', 0), createTextItem('Text 2', 1)], [])

  const { user } = db.useAuth()
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [texts, setTexts] = useState<TextItem[]>([])
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null)
  const [textSize, setTextSize] = useState(40)
  const [textColor, setTextColor] = useState('#FFFFFF')
  const [title, setTitle] = useState('')
  const [postStatus, setPostStatus] = useState<string | null>(null)
  const [isPosting, setIsPosting] = useState(false)
  const [textPositions, setTextPositions] = useState<Record<string, Point01>>({})
  const [textSizes, setTextSizes] = useState<Record<string, number>>({})
  const [textColors, setTextColors] = useState<Record<string, string>>({})
  const [sidebarWidth, setSidebarWidth] = useState(140)
  const [bottomBarHeight, setBottomBarHeight] = useState(120)

  // Keep the original initial text behavior (but only create once user starts adding text)
  useMemo(() => {
    if (texts.length === 0) setTexts(initialTexts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleImageSelect = (url: string) => setImageUrl(url)

  const handleTextChange = (id: string, value: string) => {
    setTexts((prev) => prev.map((item) => (item.id === id ? { ...item, text: value } : item)))
  }

  const handleAddText = () => {
    const newItem = createTextItem('', texts.length)
    const centerPos = { x: 0.5, y: 0.5 }
    setTexts((prev) => [...prev, newItem])
    setTextPositions((prev) => ({ ...prev, [newItem.id]: centerPos }))
    setTextSizes((prev) => ({ ...prev, [newItem.id]: textSize }))
    setTextColors((prev) => ({ ...prev, [newItem.id]: textColor }))
    setSelectedTextId(newItem.id)
  }

  const handleRemoveText = (id: string) => {
    setTexts((prev) => prev.filter((item) => item.id !== id))
    setTextPositions((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setTextSizes((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setTextColors((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    if (selectedTextId === id) setSelectedTextId(null)
  }

  const handleTextSizeChange = (size: number) => {
    setTextSize(size)
    if (selectedTextId) setTextSizes((prev) => ({ ...prev, [selectedTextId]: size }))
  }

  const handleTextColorChange = (color: string) => {
    setTextColor(color)
    if (selectedTextId) setTextColors((prev) => ({ ...prev, [selectedTextId]: color }))
  }

  const composeMemeDataUrl = async (): Promise<string | null> => {
    if (!imageUrl) return null
    const tempCanvas = document.createElement('canvas')
    const ctx = tempCanvas.getContext('2d')
    if (!ctx) return null

    const img = new Image()
    const imgLoaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Failed to load image'))
    })
    img.src = imageUrl

    await imgLoaded

    tempCanvas.width = img.width
    tempCanvas.height = img.height
    ctx.drawImage(img, 0, 0)

    texts.forEach((item) => {
      if (!item.text) return
      const pos = textPositions[item.id] || { x: 0.5, y: 0.5 }
      const fontSize = textSizes[item.id] || textSize
      const color = textColors[item.id] || textColor
      const x = pos.x * img.width
      const y = pos.y * img.height

      const borderWidth = Math.max(3, fontSize / 10)
      ctx.font = `${fontSize}px Impact, Arial Black, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      ctx.strokeStyle = '#000000'
      ctx.lineWidth = borderWidth
      ctx.lineJoin = 'round'
      ctx.miterLimit = 2

      ctx.strokeText(item.text, x, y)
      ctx.fillText(item.text, x, y)
    })

    return tempCanvas.toDataURL('image/png')
  }

  const handleDownload = () => {
    const canvas = document.getElementById('meme-canvas') as HTMLCanvasElement | null
    if (!canvas || !imageUrl) return

    const tempCanvas = document.createElement('canvas')
    const ctx = tempCanvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      tempCanvas.width = img.width
      tempCanvas.height = img.height

      ctx.drawImage(img, 0, 0)

      texts.forEach((item) => {
        if (!item.text) return
        const pos = textPositions[item.id] || { x: 0.5, y: 0.5 }
        const fontSize = textSizes[item.id] || textSize
        const color = textColors[item.id] || textColor
        const x = pos.x * img.width
        const y = pos.y * img.height

        const borderWidth = Math.max(3, fontSize / 10)
        ctx.font = `${fontSize}px Impact, Arial Black, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = color
        ctx.strokeStyle = '#000000'
        ctx.lineWidth = borderWidth
        ctx.lineJoin = 'round'
        ctx.miterLimit = 2

        ctx.strokeText(item.text, x, y)
        ctx.fillText(item.text, x, y)
      })

      const link = document.createElement('a')
      link.download = 'meme.png'
      link.href = tempCanvas.toDataURL('image/png')
      link.click()
    }

    img.src = imageUrl
  }

  const handlePost = async () => {
    setPostStatus(null)
    if (!user) {
      setPostStatus('Sign in (guest or email) to post.')
      return
    }
    if (!imageUrl) return

    setIsPosting(true)
    try {
      const imageData = await composeMemeDataUrl()
      if (!imageData) throw new Error('Failed to generate meme image')

      await db.transact([
        (db as any).tx.memes[id()].update({
          title: title.trim() ? title.trim() : undefined,
          imageData,
          createdBy: user.id,
          createdAt: Date.now(),
        }),
      ])

      setPostStatus('Posted to feed.')
    } catch (e: any) {
      setPostStatus(e?.message || 'Failed to post meme')
    } finally {
      setIsPosting(false)
    }
  }

  const handleSidebarResizeStart = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = sidebarWidth

    const handleResize = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX
      const newWidth = Math.max(100, Math.min(300, startWidth + deltaX))
      setSidebarWidth(newWidth)
    }

    const handleResizeEnd = () => {
      document.removeEventListener('mousemove', handleResize)
      document.removeEventListener('mouseup', handleResizeEnd)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'ew-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', handleResize)
    document.addEventListener('mouseup', handleResizeEnd)
  }

  const handleBottomBarResizeStart = (e: React.MouseEvent) => {
    e.preventDefault()
    const startY = e.clientY
    const startHeight = bottomBarHeight

    const handleResize = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY
      const newHeight = Math.max(80, Math.min(200, startHeight + deltaY))
      setBottomBarHeight(newHeight)
    }

    const handleResizeEnd = () => {
      document.removeEventListener('mousemove', handleResize)
      document.removeEventListener('mouseup', handleResizeEnd)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'ns-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', handleResize)
    document.addEventListener('mouseup', handleResizeEnd)
  }

  return (
    <div className="meme-generator">
      <div className="sidebar-left" style={{ width: `${sidebarWidth}px` }}>
        <ImageUpload onImageSelect={handleImageSelect} />
        <div className="resize-handle-vertical" onMouseDown={handleSidebarResizeStart} />
      </div>
      <div className="main-content">
        <div className="canvas-center">
          <CanvasPreview
            imageUrl={imageUrl}
            texts={texts}
            textSizes={textSizes}
            textColors={textColors}
            defaultTextSize={textSize}
            defaultTextColor={textColor}
            textPositions={textPositions}
            selectedTextId={selectedTextId}
            onTextPositionsChange={setTextPositions}
            onTextChange={handleTextChange}
            onTextSelect={setSelectedTextId}
            onTextRemove={handleRemoveText}
            onTextSizeChange={(id, size) => {
              setTextSizes((prev) => ({ ...prev, [id]: size }))
              if (id === selectedTextId) setTextSize(size)
            }}
            onTextColorChange={(id, color) => {
              setTextColors((prev) => ({ ...prev, [id]: color }))
              if (id === selectedTextId) setTextColor(color)
            }}
            onDownload={handleDownload}
          />
        </div>
        <div className="controls-bottom" style={{ height: `${bottomBarHeight}px` }}>
          <div className="resize-handle-horizontal" onMouseDown={handleBottomBarResizeStart} />
          <div className="controls-wrapper">
            <div className="controls-row" style={{ width: '100%' }}>
              <input
                className="meme-title-input"
                type="text"
                placeholder="Optional title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <button className="post-button" onClick={handlePost} disabled={!imageUrl || !user || isPosting}>
                {isPosting ? 'Posting…' : 'Post Meme'}
              </button>
              {postStatus ? <div className="post-status">{postStatus}</div> : null}
            </div>
            <div className="controls-row">
              <TextControls
                textSize={textSize}
                textColor={textColor}
                onAddText={handleAddText}
                onTextSizeChange={handleTextSizeChange}
                onTextColorChange={handleTextColorChange}
                hasSelectedText={!!selectedTextId}
              />
              <button className="download-button" onClick={handleDownload} disabled={!imageUrl}>
                Download Meme
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

