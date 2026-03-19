"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Upload, AlertCircle, CheckCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface FileUploaderProps {
  onUploadComplete: () => void
}

export function FileUploader({ onUploadComplete }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle")
  const [message, setMessage] = useState("")

  const acceptedFormats = [".csv", ".xlsx", ".xls", ".json", ".parquet", ".txt", ".log"]

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const uploadFile = async (file: File) => {
    setIsUploading(true)
    setStatus("idle")

    try {
      // Validate file size (100MB limit)
      const maxSize = 100 * 1024 * 1024
      if (file.size > maxSize) {
        throw new Error(`File size exceeds 100MB limit. Your file is ${(file.size / 1024 / 1024).toFixed(2)}MB`)
      }

      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("http://localhost:8000/api/upload", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.detail || "Upload failed")
      }

      setStatus("success")
      setMessage(`${file.name} uploaded successfully`)
      onUploadComplete()

      setTimeout(() => setStatus("idle"), 3000)
    } catch (error) {
      setStatus("error")
      setMessage(error instanceof Error ? error.message : `Error uploading ${file.name}`)
    } finally {
      setIsUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      uploadFile(files[0])
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (files && files.length > 0) {
      uploadFile(files[0])
    }
  }

  return (
    <Card className="border-2 border-border">
      <CardHeader>
        <CardTitle>Upload File</CardTitle>
        <CardDescription>CSV, Excel, JSON, Parquet & text formats</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center transition-colors
            ${isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
          `}
        >
          <Upload className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground mb-2">Drag & drop your file here</p>
          <p className="text-xs text-muted-foreground mb-4">or click to browse</p>
          <input
            type="file"
            id="file-input"
            onChange={handleFileSelect}
            accept={acceptedFormats.join(",")}
            disabled={isUploading}
            className="hidden"
          />
          <Button asChild variant="outline" disabled={isUploading} size="sm">
            <label htmlFor="file-input" className="cursor-pointer">
              {isUploading ? "Uploading..." : "Select File"}
            </label>
          </Button>
        </div>

        {status !== "idle" && (
          <Alert variant={status === "success" ? "default" : "destructive"}>
            <div className="flex items-center gap-2">
              {status === "success" ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <AlertDescription>{message}</AlertDescription>
            </div>
          </Alert>
        )}

        <div className="text-xs text-muted-foreground space-y-1">
          <p className="font-medium">Supported formats:</p>
          <p>{acceptedFormats.join(", ")}</p>
          <p className="mt-2">Max file size: 100MB</p>
        </div>
      </CardContent>
    </Card>
  )
}
