import React, { useState } from 'react'

function ImageUpload({ onImageSelect }) {
  const [previewUrl, setPreviewUrl] = useState(null)

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.match('image.*')) {
      alert('Please select an image file')
      return
    }

    // Create object URL for preview
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    onImageSelect(url)
  }

  return (
    <div className="image-upload">
      <label htmlFor="image-upload" className="upload-label">
        Choose Image Template
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
      </label>
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Preview"
          className="image-preview"
        />
      )}
    </div>
  )
}

export default ImageUpload
