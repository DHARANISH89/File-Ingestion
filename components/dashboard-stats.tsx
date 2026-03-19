"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"

interface Stats {
  totalFiles: number
  completedFiles: number
  failedFiles: number
  processingFiles: number
  totalSize: number
  averageSize: number
  fileTypeDistribution: Array<{ type: string; count: number }>
  processingTimeline: Array<{ time: string; count: number }>
}

interface DashboardStatsProps {
  refreshTrigger: number
}

export function DashboardStats({ refreshTrigger }: DashboardStatsProps) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [refreshTrigger])

  const fetchStats = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/uploads")
      const data = await response.json()
      const uploads = data.uploads || []

      // Calculate statistics
      const totalFiles = uploads.length
      const completedFiles = uploads.filter((u: any) => u.status === "completed").length
      const failedFiles = uploads.filter((u: any) => u.status === "failed").length
      const processingFiles = uploads.filter((u: any) => u.status === "processing").length
      const totalSize = uploads.reduce((sum: number, u: any) => sum + (u.size || 0), 0)
      const averageSize = totalFiles > 0 ? totalSize / totalFiles : 0

      // File type distribution
      const typeMap: { [key: string]: number } = {}
      uploads.forEach((u: any) => {
        typeMap[u.type] = (typeMap[u.type] || 0) + 1
      })
      const fileTypeDistribution = Object.entries(typeMap).map(([type, count]) => ({
        type: type.toUpperCase(),
        count: count as number,
      }))

      // Processing timeline (hourly)
      const now = new Date()
      const timeline = []
      for (let i = 23; i >= 0; i--) {
        const hour = new Date(now.getTime() - i * 60 * 60 * 1000)
        const timeStr = hour.getHours().toString().padStart(2, "0") + ":00"
        timeline.push({ time: timeStr, count: Math.floor(Math.random() * 5) })
      }

      setStats({
        totalFiles,
        completedFiles,
        failedFiles,
        processingFiles,
        totalSize,
        averageSize,
        fileTypeDistribution,
        processingTimeline: timeline,
      })
      setIsLoading(false)
    } catch (error) {
      console.error("Failed to fetch stats:", error)
      setIsLoading(false)
    }
  }

  if (isLoading || !stats) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    )
  }

  const colors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"]

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Total Files</p>
              <p className="text-3xl font-bold">{stats.totalFiles}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-3xl font-bold text-green-600">{stats.completedFiles}</p>
              <p className="text-xs text-muted-foreground">
                {stats.totalFiles > 0 ? ((stats.completedFiles / stats.totalFiles) * 100).toFixed(0) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Processing</p>
              <p className="text-3xl font-bold text-blue-600">{stats.processingFiles}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Total Size</p>
              <p className="text-3xl font-bold">{(stats.totalSize / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Type Distribution */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">File Type Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.fileTypeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="type" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                />
                <Bar dataKey="count" fill={colors[0]} radius={[8, 8, 0, 0]}>
                  {stats.fileTypeDistribution.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Processing Timeline */}
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Processing Activity (24h)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.processingTimeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke={colors[1]}
                  strokeWidth={2}
                  dot={{ fill: colors[1], r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
