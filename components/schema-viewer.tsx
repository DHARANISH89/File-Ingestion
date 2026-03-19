"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface SchemaViewerProps {
  schema: any
}

export function SchemaViewer({ schema }: SchemaViewerProps) {
  if (!schema) {
    return null
  }

  // Tabular schema (CSV, Excel, Parquet)
  if (schema.columns) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Dataset Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Rows</span>
              <span className="font-semibold">{schema.row_count.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Columns</span>
              <span className="font-semibold">{schema.column_count}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Column Information</CardTitle>
            <CardDescription>Data types and nullability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {schema.columns.map((col: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{col.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{col.type}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    {col.nullable && (
                      <Badge variant="outline" className="text-xs">
                        Nullable
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // JSON/Text schema
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Schema Information</CardTitle>
      </CardHeader>
      <CardContent>
        <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">{JSON.stringify(schema, null, 2)}</pre>
      </CardContent>
    </Card>
  )
}
