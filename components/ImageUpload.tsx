'use client'

import React, { useState } from 'react'

type Template = { id: number; name: string; src: string }

// Template images from public/assets/memes folder
const TEMPLATES: Template[] = [
  { id: 1, name: 'Template 1', src: '/assets/memes/download (1).jpeg' },
  { id: 2, name: 'Template 2', src: '/assets/memes/download (2).jpeg' },
  { id: 3, name: 'Template 3', src: '/assets/memes/download (3).jpeg' },
  { id: 4, name: 'Roll Safe', src: '/assets/memes/roll-safe-meme-1.jpg' },
]

export default function ImageUpload({ onImageSelect }: { onImageSelect: (url: string) => void }) {
  const [, setPreviewUrl] = useState<string | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.match('image.*')) {
      alert('Please select an image file')
      return
    }

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    setSelectedTemplate(null)
    onImageSelect(url)
  }

  const handleTemplateSelect = (template: Template) => {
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
            <img src={template.src} alt={template.name} className="template-thumbnail" />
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
        <input id="image-upload" type="file" accept="image/*" onChange={handleFileChange} />
      </label>
    </div>
  )
}

