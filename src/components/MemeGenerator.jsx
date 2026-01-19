import React, { useState } from 'react'
import ImageUpload from './ImageUpload'
import TextControls from './TextControls'
import CanvasPreview from './CanvasPreview'

function MemeGenerator() {
  const [imageUrl, setImageUrl] = useState(null)
  const [topText, setTopText] = useState('')
  const [bottomText, setBottomText] = useState('')
  const [textSize, setTextSize] = useState(40)

  const handleImageSelect = (url) => {
    setImageUrl(url)
  }

  const handleDownload = () => {
    const canvas = document.getElementById('meme-canvas')
    if (!canvas) return

    const link = document.createElement('a')
    link.download = 'meme.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="meme-generator">
      <div className="controls-section">
        <ImageUpload onImageSelect={handleImageSelect} />
        <TextControls
          topText={topText}
          bottomText={bottomText}
          textSize={textSize}
          onTopTextChange={setTopText}
          onBottomTextChange={setBottomText}
          onTextSizeChange={setTextSize}
        />
      </div>
      <CanvasPreview
        imageUrl={imageUrl}
        topText={topText}
        bottomText={bottomText}
        textSize={textSize}
        onDownload={handleDownload}
      />
    </div>
  )
}

export default MemeGenerator
