"use client"

export function DashboardHeader() {
  return (
    <div className="border-b border-border bg-card">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">File Ingestion</h1>
            <p className="text-muted-foreground mt-1">Upload and process CSV, Excel, JSON, Parquet & text files</p>
          </div>
        </div>
      </div>
    </div>
  )
}
