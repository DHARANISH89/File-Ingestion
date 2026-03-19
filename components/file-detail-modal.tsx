"use client"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DataPreview } from "./data-preview"
import { SchemaViewer } from "./schema-viewer"

interface Upload {
  id: string
  filename: string
  type: string
  status: string
  created_at: string
  size: number
  preview?: any[]
  schema?: any
  error?: string
}

interface FileDetailModalProps {
  upload: Upload
  onClose: () => void
}

export function FileDetailModal({ upload, onClose }: FileDetailModalProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatSize = (bytes: number) => {
    return (bytes / 1024).toFixed(2) + " KB"
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{upload.filename}</DialogTitle>
          <DialogDescription>Uploaded on {formatDate(upload.created_at)}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-2 mb-6">
          <Card className="col-span-1">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground mb-1">File Type</p>
              <p className="font-semibold text-sm capitalize">{upload.type}</p>
            </CardContent>
          </Card>
          <Card className="col-span-1">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground mb-1">File Size</p>
              <p className="font-semibold text-sm">{formatSize(upload.size)}</p>
            </CardContent>
          </Card>
          <Card className="col-span-2">
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground mb-1">Status</p>
              <Badge className="bg-green-50 text-green-700">Completed</Badge>
            </CardContent>
          </Card>
        </div>

        {upload.schema && (
          <Tabs defaultValue="preview" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="preview">Data Preview</TabsTrigger>
              <TabsTrigger value="schema">Schema</TabsTrigger>
            </TabsList>

            <TabsContent value="preview" className="space-y-4">
              <DataPreview upload={upload} />
            </TabsContent>

            <TabsContent value="schema" className="space-y-4">
              <SchemaViewer schema={upload.schema} />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
