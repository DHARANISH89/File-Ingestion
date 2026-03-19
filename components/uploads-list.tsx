"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { FileJson, FileText, Sheet, File } from "lucide-react"
import { FileDetailModal } from "./file-detail-modal"

interface Upload {
  id: string
  filename: string
  type: string
  status: "processing" | "completed" | "failed"
  created_at: string
  size: number
  preview?: any[]
  schema?: any
  error?: string
}

interface UploadsListProps {
  refreshTrigger: number
}

export function UploadsList({ refreshTrigger }: UploadsListProps) {
  const [uploads, setUploads] = useState<Upload[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedUpload, setSelectedUpload] = useState<Upload | null>(null)

  useEffect(() => {
    fetchUploads()
    const interval = setInterval(fetchUploads, 2000)
    return () => clearInterval(interval)
  }, [refreshTrigger])

  const fetchUploads = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/uploads")
      const data = await response.json()
      setUploads(data.uploads || [])
      setIsLoading(false)
    } catch (error) {
      console.error("Failed to fetch uploads:", error)
      setIsLoading(false)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "csv":
        return <Sheet className="h-5 w-5" />
      case "excel":
        return <Sheet className="h-5 w-5" />
      case "json":
        return <FileJson className="h-5 w-5" />
      case "parquet":
        return <FileText className="h-5 w-5" />
      case "text":
        return <FileText className="h-5 w-5" />
      default:
        return <File className="h-5 w-5" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "processing":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700">
            Processing
          </Badge>
        )
      case "completed":
        return <Badge className="bg-green-50 text-green-700">Completed</Badge>
      case "failed":
        return <Badge variant="destructive">Failed</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  if (isLoading && uploads.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Uploads</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Spinner />
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Processed Files</CardTitle>
          <CardDescription>{uploads.length} total upload(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {uploads.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No files uploaded yet. Start by uploading a file!</p>
          ) : (
            <div className="space-y-3">
              {uploads.map((upload) => (
                <div
                  key={upload.id}
                  className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="text-muted-foreground flex-shrink-0">{getIcon(upload.type)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{upload.filename}</p>
                      <p className="text-xs text-muted-foreground">{(upload.size / 1024).toFixed(2)} KB</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {getStatusBadge(upload.status)}
                    {upload.status === "processing" && <Spinner />}
                    {upload.status === "completed" && (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedUpload(upload)}>
                        View
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedUpload && <FileDetailModal upload={selectedUpload} onClose={() => setSelectedUpload(null)} />}
    </>
  )
}
