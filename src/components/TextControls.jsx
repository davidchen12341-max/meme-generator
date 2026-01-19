import React from 'react'

function TextControls({
  topText,
  bottomText,
  textSize,
  onTopTextChange,
  onBottomTextChange,
  onTextSizeChange,
}) {
  return (
    <div className="text-controls">
      <div className="text-input-group">
        <label htmlFor="top-text">Top Text</label>
        <input
          id="top-text"
          type="text"
          value={topText}
          onChange={(e) => onTopTextChange(e.target.value)}
          placeholder="Enter top text..."
        />
      </div>
      <div className="text-input-group">
        <label htmlFor="bottom-text">Bottom Text</label>
        <input
          id="bottom-text"
          type="text"
          value={bottomText}
          onChange={(e) => onBottomTextChange(e.target.value)}
          placeholder="Enter bottom text..."
        />
      </div>
      <div className="size-control">
        <label htmlFor="text-size">Text Size: <span className="size-value">{textSize}px</span></label>
        <input
          id="text-size"
          type="range"
          min="20"
          max="100"
          value={textSize}
          onChange={(e) => onTextSizeChange(Number(e.target.value))}
          className="size-slider"
        />
      </div>
    </div>
  )
}

export default TextControls
