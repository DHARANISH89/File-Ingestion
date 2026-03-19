"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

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

interface DataPreviewProps {
  upload: Upload
}

export function DataPreview({ upload }: DataPreviewProps) {
  if (upload.type === "json" || upload.type === "text") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm max-h-96">
            {JSON.stringify(upload.preview, null, 2)}
          </pre>
        </CardContent>
      </Card>
    )
  }

  // Tabular data (CSV, Excel, Parquet)
  if (Array.isArray(upload.preview) && upload.preview.length > 0) {
    const columns = Object.keys(upload.preview[0])

    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Data Preview</CardTitle>
          <CardDescription>Showing first {upload.preview.length} rows</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col} className="whitespace-nowrap">
                    {col}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {upload.preview.map((row, idx) => (
                <TableRow key={idx}>
                  {columns.map((col) => (
                    <TableCell key={col} className="max-w-xs truncate">
                      {String(row[col] ?? "")}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="pt-6 text-center text-muted-foreground">No preview available</CardContent>
    </Card>
  )
}
