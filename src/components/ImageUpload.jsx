import React, { useState } from 'react'

// Template images from public/assets/memes folder
const TEMPLATES = [
  { id: 1, name: 'Template 1', src: '/assets/memes/download (1).jpeg' },
  { id: 2, name: 'Template 2', src: '/assets/memes/download (2).jpeg' },
  { id: 3, name: 'Template 3', src: '/assets/memes/download (3).jpeg' },
  { id: 4, name: 'Roll Safe', src: '/assets/memes/roll-safe-meme-1.jpg' },
]

function ImageUpload({ onImageSelect }) {
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedTemplate, setSelectedTemplate] = useState(null)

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
    setSelectedTemplate(null)
    onImageSelect(url)
  }

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template.id)
    setPreviewUrl(null)
    onImageSelect(template.src)
  }

  return (
    <div className="image-upload">
      <h3 className="section-title">Choose a Template</h3>
      <div className="template-gallery">
        {TEMPLATES.map((template) => (
          <div
            key={template.id}
            className={`template-item ${selectedTemplate === template.id ? 'selected' : ''}`}
            onClick={() => handleTemplateSelect(template)}
          >
            <img
              src={template.src}
              alt={template.name}
              className="template-thumbnail"
            />
            <div className="template-overlay">
              <span className="template-name">{template.name}</span>
            </div>
          </div>
        ))}
      </div>
      
      <div className="upload-divider">
        <span>OR</span>
      </div>

      <label htmlFor="image-upload" className="upload-label">
        Upload Your Own Image
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
      </label>
    </div>
  )
}

export default ImageUpload
