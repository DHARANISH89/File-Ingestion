"use client"

import { useState } from "react"
import { FileUploader } from "@/components/file-uploader"
import { UploadsList } from "@/components/uploads-list"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardStats } from "@/components/dashboard-stats"

export default function Home() {
  const [uploads, setUploads] = useState([])
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleUploadComplete = () => {
    setRefreshTrigger((prev) => prev + 1)
  }

  return (
    <main className="min-h-screen bg-background">
      <DashboardHeader />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <DashboardStats refreshTrigger={refreshTrigger} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          {/* Upload Section */}
          <div className="lg:col-span-1">
            <FileUploader onUploadComplete={handleUploadComplete} />
          </div>

          {/* Uploads List */}
          <div className="lg:col-span-2">
            <UploadsList refreshTrigger={refreshTrigger} />
          </div>
        </div>
      </div>
    </main>
  )
}
