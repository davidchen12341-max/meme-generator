import React, { useEffect, useRef } from 'react'

function CanvasPreview({ imageUrl, topText, bottomText, textSize, onDownload }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageUrl) return

    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      // Set canvas dimensions to match image
      canvas.width = img.width
      canvas.height = img.height

      // Draw image
      ctx.drawImage(img, 0, 0)

      // Configure text styling
      const fontFamily = 'Impact, Arial Black, sans-serif'
      const borderWidth = Math.max(2, textSize / 20) // Proportional border width

      // Draw top text
      if (topText) {
        ctx.font = `${textSize}px ${fontFamily}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        
        const x = canvas.width / 2
        const y = 20 // Padding from top
        
        // Draw text with wrapping
        drawTextWithBorder(ctx, topText, x, y, textSize, borderWidth, canvas.width - 40)
      }

      // Draw bottom text
      if (bottomText) {
        ctx.font = `${textSize}px ${fontFamily}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        
        const x = canvas.width / 2
        const y = canvas.height - 20 // Padding from bottom
        
        // Draw text with wrapping
        drawTextWithBorder(ctx, bottomText, x, y, textSize, borderWidth, canvas.width - 40, true)
      }
    }

    img.src = imageUrl
  }, [imageUrl, topText, bottomText, textSize])

  const drawTextWithBorder = (ctx, text, x, y, fontSize, borderWidth, maxWidth, isBottom = false) => {
    // Split text into lines that fit within maxWidth
    const words = text.split(' ')
    const lines = []
    let currentLine = words[0]

    for (let i = 1; i < words.length; i++) {
      const testLine = currentLine + ' ' + words[i]
      const metrics = ctx.measureText(testLine)
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine)
        currentLine = words[i]
      } else {
        currentLine = testLine
      }
    }
    lines.push(currentLine)

    // Draw each line
    const lineHeight = fontSize * 1.2
    lines.forEach((line, index) => {
      let lineY
      if (isBottom) {
        // For bottom text, draw from bottom up
        lineY = y - (lines.length - 1 - index) * lineHeight
      } else {
        // For top text, draw from top down
        lineY = y + index * lineHeight
      }

      // Set text styling
      ctx.strokeStyle = '#000000'
      ctx.fillStyle = '#FFFFFF'
      ctx.lineWidth = borderWidth
      ctx.lineJoin = 'round'
      ctx.miterLimit = 2

      // Draw stroke (border) first
      ctx.strokeText(line, x, lineY)
      // Then draw fill (text)
      ctx.fillText(line, x, lineY)
    })
  }

  return (
    <div className="canvas-preview">
      <div className="canvas-container">
        <canvas
          id="meme-canvas"
          ref={canvasRef}
          style={{ display: imageUrl ? 'block' : 'none' }}
        />
        {!imageUrl && (
          <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
            Upload an image to get started
          </div>
        )}
      </div>
      <button
        className="download-button"
        onClick={onDownload}
        disabled={!imageUrl}
      >
        Download Meme
      </button>
    </div>
  )
}

export default CanvasPreview
