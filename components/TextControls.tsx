'use client'

import React from 'react'

export default function TextControls({
  textSize,
  textColor,
  onAddText,
  onTextSizeChange,
  onTextColorChange,
  hasSelectedText,
}: {
  textSize: number
  textColor: string
  onAddText: () => void
  onTextSizeChange: (size: number) => void
  onTextColorChange: (color: string) => void
  hasSelectedText: boolean
}) {
  return (
    <div className="text-controls">
      <button type="button" className="add-text-btn" onClick={onAddText}>
        + Add Text
      </button>
      <div className="size-control">
        <label htmlFor="text-size">
          Size: <span className="size-value">{textSize}px</span>
        </label>
        <input
          id="text-size"
          type="range"
          min="20"
          max="100"
          value={textSize}
          onChange={(e) => onTextSizeChange(Number(e.target.value))}
          className="size-slider"
          disabled={!hasSelectedText}
        />
      </div>
      <div className="color-control">
        <label htmlFor="text-color">Color</label>
        <div className="color-picker-wrapper">
          <input
            id="text-color"
            type="color"
            value={textColor}
            onChange={(e) => onTextColorChange(e.target.value)}
            className="color-picker"
            disabled={!hasSelectedText}
          />
          <span className="color-value">{textColor}</span>
        </div>
      </div>
    </div>
  )
}

