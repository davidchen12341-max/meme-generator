import React, { useEffect, useRef, useState } from 'react'

function CanvasPreview({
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
}) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const textBoxRefs = useRef({})
  const dragRef = useRef({
    activeKey: null,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
  })
  const resizeRef = useRef({
    activeKey: null,
    startWidth: 0,
    startHeight: 0,
    startX: 0,
    startY: 0,
  })
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })

  const calculateScale = (imgWidth, imgHeight, containerWidth, containerHeight) => {
    if (!imgWidth || !imgHeight || !containerWidth || !containerHeight) return 1
    
    // Use 85% of container to leave some padding, but ensure consistent fill
    const availableWidth = containerWidth * 0.85
    const availableHeight = containerHeight * 0.85
    
    // Calculate scale to fill the container consistently
    // Use the smaller scale to fit within bounds (contain strategy)
    const scaleX = availableWidth / imgWidth
    const scaleY = availableHeight / imgHeight
    
    // Use the smaller scale to ensure image fits, but make it consistent
    // by always using the same percentage of container
    return Math.min(scaleX, scaleY)
  }

  useEffect(() => {
    if (!imageUrl) return

    const img = new Image()
    img.onload = () => {
      setImageDimensions({ width: img.width, height: img.height })
      
      // Wait a tick to ensure container is rendered
      setTimeout(() => {
        const container = containerRef.current
        if (container) {
          const containerWidth = container.clientWidth
          const containerHeight = container.clientHeight
          if (containerWidth > 0 && containerHeight > 0) {
            const newScale = calculateScale(img.width, img.height, containerWidth, containerHeight)
            setScale(newScale)
            setContainerSize({ width: containerWidth, height: containerHeight })
          }
        }
      }, 0)
    }
    img.src = imageUrl
  }, [imageUrl])

  // Recalculate scale when container size changes
  useEffect(() => {
    if (!imageUrl || !imageDimensions.width || !imageDimensions.height) return

    const updateScale = () => {
      const container = containerRef.current
      if (container) {
        const width = container.clientWidth
        const height = container.clientHeight
        if (width > 0 && height > 0) {
          const newScale = calculateScale(imageDimensions.width, imageDimensions.height, width, height)
          setScale(newScale)
          setContainerSize({ width, height })
        }
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      updateScale()
    })

    const container = containerRef.current
    if (container) {
      resizeObserver.observe(container)
      // Also update immediately
      updateScale()
    }

    return () => {
      if (container) {
        resizeObserver.unobserve(container)
      }
    }
  }, [imageUrl, imageDimensions])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageUrl) return

    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
    }
    img.src = imageUrl
  }, [imageUrl])

  const getCanvasPoint = (e) => {
    const container = containerRef.current
    if (!container) return { x: 0, y: 0 }
    const rect = container.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  const handleTextPointerDown = (e, textId) => {
    // Don't start drag if clicking on resize handle or delete button
    if (e.target.classList.contains('resize-handle') || e.target.classList.contains('delete-text-btn')) {
      return
    }
    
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

  const handlePointerMove = (e) => {
    const container = containerRef.current
    if (!container) return

    const pt = getCanvasPoint(e)
    const dragging = dragRef.current.activeKey

    if (dragging && onTextPositionsChange) {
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

  const handlePointerUp = (e) => {
    const container = containerRef.current
    if (!container) return
    
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current = { activeKey: null, pointerId: null, offsetX: 0, offsetY: 0 }
      container.releasePointerCapture?.(e.pointerId)
    }
  }

  const handleResizeStart = (e, textId, corner) => {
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

    const container = containerRef.current
    if (container) {
      container.setPointerCapture?.(e.pointerId)
    }
  }

  const handleResizeMove = (e) => {
    if (!resizeRef.current.activeKey) return

    const { activeKey, startWidth, startHeight, startX, startY, corner } = resizeRef.current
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
      textElement.style.width = `${newWidth}px`
      textElement.style.height = 'auto'
      textElement.style.minHeight = `${newHeight}px`
    }
    
    e.preventDefault()
  }

  const handleResizeEnd = (e) => {
    if (resizeRef.current.activeKey) {
      resizeRef.current = { activeKey: null }
      const container = containerRef.current
      if (container) {
        container.releasePointerCapture?.(e.pointerId)
      }
    }
  }

  const handleTextBlur = (id, e) => {
    const text = e.target.textContent || ''
    onTextChange(id, text)
  }

  // Initialize text content when element is created or when text changes externally (not from user input)
  useEffect(() => {
    texts.forEach((item) => {
      const textElement = textBoxRefs.current[item.id]
      if (textElement) {
        // Only update if element is not focused (user is not editing)
        if (document.activeElement !== textElement) {
          const currentText = textElement.textContent || ''
          // Only update if content is different
          if (currentText !== item.text) {
            textElement.textContent = item.text || ''
          }
        }
      }
    })
  }, [texts])

  const handleTextKeyDown = (e, id) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (e.target.textContent.trim() === '' || (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onTextRemove(id)
      }
    }
    if (e.key === 'Escape') {
      e.target.blur()
      onTextSelect(null)
    }
  }

  const handleContainerClick = (e) => {
    if (e.target === containerRef.current || e.target === canvasRef.current) {
      onTextSelect(null)
    }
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
  }, [textPositions, onTextPositionsChange])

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
              flexShrink: 0
            }}
          />
        )}
        {!imageUrl && (
          <div className="canvas-placeholder">
            Select a template or upload an image to get started
          </div>
        )}
        
        {imageUrl && texts.map((item) => {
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
                // Only start drag if clicking on wrapper, not text box
                if (e.target === e.currentTarget) {
                  handleTextPointerDown(e, item.id)
                } else {
                  // If clicking on text box, select it
                  onTextSelect(item.id)
                }
              }}
            >
              <div
                ref={(el) => {
                  if (el) {
                    textBoxRefs.current[item.id] = el
                    // Initialize content only if it's empty or different
                    if (el.textContent !== item.text) {
                      el.textContent = item.text || ''
                    }
                  }
                }}
                id={`text-box-${item.id}`}
                className={`text-box ${isSelected ? 'selected' : ''}`}
                style={{
                  fontSize: `${fontSize}px`,
                  color: color,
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
                onFocus={(e) => {
                  onTextSelect(item.id)
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  onTextSelect(item.id)
                }}
                onPointerDown={(e) => {
                  // Stop event from bubbling to wrapper to prevent drag
                  e.stopPropagation()
                  // Select immediately on pointer down
                  onTextSelect(item.id)
                }}
                onInput={(e) => {
                  // Update text as user types - this preserves cursor position naturally
                  const text = e.target.textContent || ''
                  onTextChange(item.id, text)
                }}
                suppressHydrationWarning
              />
              {isSelected && (
                <>
                  {['nw', 'ne', 'sw', 'se'].map((corner) => (
                    <div
                      key={corner}
                      className={`resize-handle resize-${corner}`}
                      onPointerDown={(e) => {
                        e.stopPropagation()
                        handleResizeStart(e, item.id, corner)
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                      }}
                    />
                  ))}
                  <button
                    className="delete-text-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      onTextRemove(item.id)
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                    }}
                  >
                    ×
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default CanvasPreview
