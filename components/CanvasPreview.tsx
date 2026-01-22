'use client'

import React, { useEffect, useRef, useState } from 'react'

export type TextItem = {
  id: string
  text: string
  label?: string
  index?: number
}

type Point01 = { x: number; y: number }

export default function CanvasPreview({
  imageUrl,
  texts,
  textSizes,
  textColors,
  defaultTextSize,
  defaultTextColor,
  textPositions,
  selectedTextId,
  onTextPositionsChange,
  onTextChange,
  onTextSelect,
  onTextRemove,
  onTextSizeChange,
  onTextColorChange,
  onDownload,
}: {
  imageUrl: string | null
  texts: TextItem[]
  textSizes: Record<string, number>
  textColors: Record<string, string>
  defaultTextSize: number
  defaultTextColor: string
  textPositions: Record<string, Point01>
  selectedTextId: string | null
  onTextPositionsChange: React.Dispatch<React.SetStateAction<Record<string, Point01>>>
  onTextChange: (id: string, value: string) => void
  onTextSelect: (id: string | null) => void
  onTextRemove: (id: string) => void
  onTextSizeChange: (id: string, size: number) => void
  onTextColorChange: (id: string, color: string) => void
  onDownload: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const textBoxRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const dragRef = useRef<{ activeKey: string | null; pointerId: number | null; offsetX: number; offsetY: number }>({
    activeKey: null,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
  })
  const resizeRef = useRef<{
    activeKey: string | null
    corner?: string
    startWidth?: number
    startHeight?: number
    startX?: number
    startY?: number
  }>({
    activeKey: null,
  })
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [, setContainerSize] = useState({ width: 0, height: 0 })

  const calculateScale = (imgWidth: number, imgHeight: number, containerWidth: number, containerHeight: number) => {
    if (!imgWidth || !imgHeight || !containerWidth || !containerHeight) return 1
    const availableWidth = containerWidth * 0.85
    const availableHeight = containerHeight * 0.85
    const scaleX = availableWidth / imgWidth
    const scaleY = availableHeight / imgHeight
    return Math.min(scaleX, scaleY)
  }

  useEffect(() => {
    if (!imageUrl) return

    const img = new Image()
    img.onload = () => {
      setImageDimensions({ width: img.width, height: img.height })
      setTimeout(() => {
        const container = containerRef.current
        if (!container) return
        const containerWidth = container.clientWidth
        const containerHeight = container.clientHeight
        if (containerWidth > 0 && containerHeight > 0) {
          const newScale = calculateScale(img.width, img.height, containerWidth, containerHeight)
          setScale(newScale)
          setContainerSize({ width: containerWidth, height: containerHeight })
        }
      }, 0)
    }
    img.src = imageUrl
  }, [imageUrl])

  useEffect(() => {
    if (!imageUrl || !imageDimensions.width || !imageDimensions.height) return

    const updateScale = () => {
      const container = containerRef.current
      if (!container) return
      const width = container.clientWidth
      const height = container.clientHeight
      if (width > 0 && height > 0) {
        const newScale = calculateScale(imageDimensions.width, imageDimensions.height, width, height)
        setScale(newScale)
        setContainerSize({ width, height })
      }
    }

    const ro = new ResizeObserver(() => updateScale())
    const container = containerRef.current
    if (container) {
      ro.observe(container)
      updateScale()
    }
    return () => {
      if (container) ro.unobserve(container)
    }
  }, [imageUrl, imageDimensions.height, imageDimensions.width])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageUrl) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
    }
    img.src = imageUrl
  }, [imageUrl])

  const getCanvasPoint = (e: PointerEvent | React.PointerEvent) => {
    const container = containerRef.current
    if (!container) return { x: 0, y: 0 }
    const rect = container.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const handleTextPointerDown = (e: React.PointerEvent, textId: string) => {
    const target = e.target as HTMLElement
    if (target.classList.contains('resize-handle') || target.classList.contains('delete-text-btn')) return

    e.stopPropagation()
    onTextSelect(textId)

    const container = containerRef.current
    if (!container) return

    const pt = getCanvasPoint(e)
    const pos = textPositions[textId] || { x: 0.5, y: 0.5 }
    const containerWidth = container.clientWidth
    const containerHeight = container.clientHeight
    const currentX = pos.x * containerWidth
    const currentY = pos.y * containerHeight

    dragRef.current = {
      activeKey: textId,
      pointerId: e.pointerId,
      offsetX: currentX - pt.x,
      offsetY: currentY - pt.y,
    }

    e.preventDefault()
    container.setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent) => {
    const container = containerRef.current
    if (!container) return

    const pt = getCanvasPoint(e)
    const dragging = dragRef.current.activeKey

    if (dragging) {
      e.preventDefault()
      const containerWidth = container.clientWidth
      const containerHeight = container.clientHeight
      const nextX = pt.x + dragRef.current.offsetX
      const nextY = pt.y + dragRef.current.offsetY

      onTextPositionsChange((prev) => ({
        ...prev,
        [dragging]: {
          x: Math.max(0, Math.min(1, nextX / containerWidth)),
          y: Math.max(0, Math.min(1, nextY / containerHeight)),
        },
      }))
    }
  }

  const handlePointerUp = (e: PointerEvent) => {
    const container = containerRef.current
    if (!container) return
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current = { activeKey: null, pointerId: null, offsetX: 0, offsetY: 0 }
      container.releasePointerCapture?.(e.pointerId)
    }
  }

  const handleResizeStart = (e: React.PointerEvent, textId: string, corner: string) => {
    e.stopPropagation()
    e.preventDefault()
    const textElement = document.getElementById(`text-box-${textId}`)
    if (!textElement) return

    const rect = textElement.getBoundingClientRect()
    resizeRef.current = {
      activeKey: textId,
      corner,
      startWidth: rect.width,
      startHeight: rect.height,
      startX: e.clientX,
      startY: e.clientY,
    }

    containerRef.current?.setPointerCapture?.(e.pointerId)
  }

  const handleResizeMove = (e: PointerEvent) => {
    if (!resizeRef.current.activeKey) return

    const { activeKey, startWidth = 0, startHeight = 0, startX = 0, startY = 0, corner = '' } = resizeRef.current
    const deltaX = e.clientX - startX
    const deltaY = e.clientY - startY

    let newWidth = startWidth
    let newHeight = startHeight

    if (corner.includes('e')) newWidth = Math.max(80, startWidth + deltaX)
    if (corner.includes('w')) newWidth = Math.max(80, startWidth - deltaX)
    if (corner.includes('s')) newHeight = Math.max(30, startHeight + deltaY)
    if (corner.includes('n')) newHeight = Math.max(30, startHeight - deltaY)

    const textElement = document.getElementById(`text-box-${activeKey}`)
    if (textElement) {
      ;(textElement as HTMLElement).style.width = `${newWidth}px`
      ;(textElement as HTMLElement).style.height = 'auto'
      ;(textElement as HTMLElement).style.minHeight = `${newHeight}px`
    }

    e.preventDefault()
  }

  const handleResizeEnd = (e: PointerEvent) => {
    if (resizeRef.current.activeKey) {
      resizeRef.current = { activeKey: null }
      containerRef.current?.releasePointerCapture?.(e.pointerId)
    }
  }

  const handleTextBlur = (id: string, e: React.FocusEvent<HTMLDivElement>) => {
    const text = e.currentTarget.textContent || ''
    onTextChange(id, text)
  }

  useEffect(() => {
    texts.forEach((item) => {
      const textElement = textBoxRefs.current[item.id]
      if (!textElement) return
      if (document.activeElement === textElement) return
      const currentText = textElement.textContent || ''
      if (currentText !== item.text) textElement.textContent = item.text || ''
    })
  }, [texts])

  const handleTextKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, id: string) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const text = (e.currentTarget.textContent || '').trim()
      if (text === '' || e.metaKey || e.ctrlKey) {
        e.preventDefault()
        onTextRemove(id)
      }
    }
    if (e.key === 'Escape') {
      e.currentTarget.blur()
      onTextSelect(null)
    }
  }

  const handleContainerClick = (e: React.MouseEvent) => {
    if (e.target === containerRef.current || e.target === canvasRef.current) onTextSelect(null)
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener('pointermove', handlePointerMove)
    container.addEventListener('pointermove', handleResizeMove)
    container.addEventListener('pointerup', handlePointerUp)
    container.addEventListener('pointerup', handleResizeEnd)

    return () => {
      container.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointermove', handleResizeMove)
      container.removeEventListener('pointerup', handlePointerUp)
      container.removeEventListener('pointerup', handleResizeEnd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textPositions])

  return (
    <div className="canvas-preview">
      <div
        ref={containerRef}
        className="canvas-container"
        onClick={handleContainerClick}
        style={{ position: 'relative', width: '100%', height: '100%' }}
      >
        {imageUrl && imageDimensions.width > 0 && (
          <canvas
            id="meme-canvas"
            ref={canvasRef}
            style={{
              display: 'block',
              width: `${imageDimensions.width * scale}px`,
              height: `${imageDimensions.height * scale}px`,
              maxWidth: '85%',
              maxHeight: '85%',
              objectFit: 'contain',
              flexShrink: 0,
            }}
          />
        )}
        {!imageUrl && <div className="canvas-placeholder">Select a template or upload an image to get started</div>}

        {imageUrl &&
          texts.map((item) => {
            const pos = textPositions[item.id] || { x: 0.5, y: 0.5 }
            const fontSize = textSizes[item.id] || defaultTextSize
            const color = textColors[item.id] || defaultTextColor
            const isSelected = selectedTextId === item.id

            return (
              <div
                key={item.id}
                className={`text-box-wrapper ${isSelected ? 'selected' : ''}`}
                style={{
                  position: 'absolute',
                  left: `${pos.x * 100}%`,
                  top: `${pos.y * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) handleTextPointerDown(e, item.id)
                  else onTextSelect(item.id)
                }}
              >
                <div
                  ref={(el) => {
                    textBoxRefs.current[item.id] = el
                    if (el && el.textContent !== item.text) el.textContent = item.text || ''
                  }}
                  id={`text-box-${item.id}`}
                  className={`text-box ${isSelected ? 'selected' : ''}`}
                  style={{
                    fontSize: `${fontSize}px`,
                    color,
                    minWidth: '100px',
                    minHeight: '30px',
                    padding: '8px',
                    cursor: 'text',
                    direction: 'ltr',
                    textAlign: 'center',
                  }}
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => handleTextBlur(item.id, e)}
                  onKeyDown={(e) => handleTextKeyDown(e, item.id)}
                  onFocus={() => onTextSelect(item.id)}
                  onClick={(e) => {
                    e.stopPropagation()
                    onTextSelect(item.id)
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    onTextSelect(item.id)
                  }}
                  onInput={(e) => {
                    const text = (e.currentTarget.textContent || '').toString()
                    onTextChange(item.id, text)
                  }}
                  suppressHydrationWarning
                />
                {isSelected && (
                  <>
                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <div
                        key={corner}
                        className={`resize-handle resize-${corner}`}
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          handleResizeStart(e, item.id, corner)
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ))}
                    <button
                      type="button"
                      className="delete-text-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        e.preventDefault()
                        onTextRemove(item.id)
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            )
          })}
      </div>

      <div style={{ display: 'none' }}>
        <button type="button" onClick={onDownload}>
          Download
        </button>
      </div>
    </div>
  )
}

