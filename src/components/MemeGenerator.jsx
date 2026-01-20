import React, { useMemo, useState } from 'react'
import ImageUpload from './ImageUpload'
import TextControls from './TextControls'
import CanvasPreview from './CanvasPreview'

const defaultPositionForIndex = (index) => {
  // Spread text blocks vertically from top to bottom
  const clampedIndex = Math.max(0, index)
  const y = Math.min(0.9, 0.15 + clampedIndex * 0.2)
  return { x: 0.5, y }
}

const createTextItem = (label, index = 0) => ({
  id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  text: '',
  label,
  index,
})

function MemeGenerator() {
  const initialTexts = useMemo(
    () => [createTextItem('Text 1', 0), createTextItem('Text 2', 1)],
    []
  )
  const [imageUrl, setImageUrl] = useState(null)
  const [texts, setTexts] = useState([])
  const [selectedTextId, setSelectedTextId] = useState(null)
  const [textSize, setTextSize] = useState(40)
  const [textColor, setTextColor] = useState('#FFFFFF')
  const [textPositions, setTextPositions] = useState({})
  const [textSizes, setTextSizes] = useState({})
  const [textColors, setTextColors] = useState({})
  const [sidebarWidth, setSidebarWidth] = useState(140)
  const [bottomBarHeight, setBottomBarHeight] = useState(120)

  const handleImageSelect = (url) => {
    setImageUrl(url)
  }

  const handleTextChange = (id, value) => {
    setTexts((prev) => prev.map((item) => (item.id === id ? { ...item, text: value } : item)))
  }

  const handleAddText = () => {
    const newItem = createTextItem('', texts.length)
    const centerPos = { x: 0.5, y: 0.5 }
    setTexts((prev) => [...prev, newItem])
    setTextPositions((prev) => ({
      ...prev,
      [newItem.id]: centerPos,
    }))
    setTextSizes((prev) => ({
      ...prev,
      [newItem.id]: textSize,
    }))
    setTextColors((prev) => ({
      ...prev,
      [newItem.id]: textColor,
    }))
    setSelectedTextId(newItem.id)
  }

  const handleRemoveText = (id) => {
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
    if (selectedTextId === id) {
      setSelectedTextId(null)
    }
  }

  const handleTextSizeChange = (size) => {
    setTextSize(size)
    if (selectedTextId) {
      setTextSizes((prev) => ({
        ...prev,
        [selectedTextId]: size,
      }))
    }
  }

  const handleTextColorChange = (color) => {
    setTextColor(color)
    if (selectedTextId) {
      setTextColors((prev) => ({
        ...prev,
        [selectedTextId]: color,
      }))
    }
  }

  const handleDownload = () => {
    const canvas = document.getElementById('meme-canvas')
    const container = document.querySelector('.canvas-container')
    if (!canvas || !container) return

    // Create a temporary canvas to combine image and text
    const tempCanvas = document.createElement('canvas')
    const ctx = tempCanvas.getContext('2d')
    const img = new Image()
    
    img.onload = () => {
      tempCanvas.width = img.width
      tempCanvas.height = img.height
      
      // Draw the image
      ctx.drawImage(img, 0, 0)
      
      // Draw all text elements
      texts.forEach((item) => {
        if (!item.text) return
        
        const pos = textPositions[item.id] || { x: 0.5, y: 0.5 }
        const fontSize = textSizes[item.id] || defaultTextSize
        const color = textColors[item.id] || defaultTextColor
        const x = pos.x * img.width
        const y = pos.y * img.height
        
        // Configure text styling
        const borderWidth = Math.max(3, fontSize / 10)
        ctx.font = `${fontSize}px Impact, Arial Black, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = color
        ctx.strokeStyle = '#000000'
        ctx.lineWidth = borderWidth
        ctx.lineJoin = 'round'
        ctx.miterLimit = 2
        
        // Draw text with border
        ctx.strokeText(item.text, x, y)
        ctx.fillText(item.text, x, y)
      })
      
      // Download
      const link = document.createElement('a')
      link.download = 'meme.png'
      link.href = tempCanvas.toDataURL('image/png')
      link.click()
    }
    
    img.src = imageUrl
  }

  const handleSidebarResizeStart = (e) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = sidebarWidth
    
    const handleResize = (moveEvent) => {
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

  const handleBottomBarResizeStart = (e) => {
    e.preventDefault()
    const startY = e.clientY
    const startHeight = bottomBarHeight
    
    const handleResize = (moveEvent) => {
      const deltaY = startY - moveEvent.clientY // Inverted because we're dragging up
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
        <div
          className="resize-handle-vertical"
          onMouseDown={handleSidebarResizeStart}
        />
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
          <div
            className="resize-handle-horizontal"
            onMouseDown={handleBottomBarResizeStart}
          />
          <div className="controls-wrapper">
            <div className="controls-row">
              <TextControls
                textSize={textSize}
                textColor={textColor}
                onAddText={handleAddText}
                onTextSizeChange={handleTextSizeChange}
                onTextColorChange={handleTextColorChange}
                hasSelectedText={!!selectedTextId}
              />
              <button
                className="download-button"
                onClick={handleDownload}
                disabled={!imageUrl}
              >
                Download Meme
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MemeGenerator
