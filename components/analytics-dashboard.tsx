"use client"

import { Card } from "@/components/ui/card"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { ProcessedData } from "@/lib/types"
import { MessageSquare, Users, TrendingUp, Clock } from "lucide-react"

interface AnalyticsDashboardProps {
  data: ProcessedData
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          backgroundColor: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
          borderRadius: "8px",
          padding: "8px 12px",
        }}
      >
        {payload.map((entry: any, index: number) => (
          <div key={index} style={{ color: "#ffffff" }}>
            <span style={{ fontWeight: 600 }}>{entry.name}: </span>
            <span>{entry.value}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

const PIE_COLORS = ["#FF00FF", "#00FFFF", "#FF0000", "#00FF00", "#FFFF00", "#FF6600", "#9900FF", "#FF0099"]

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  // Prepare data for charts
  const messagesByUserData = Object.entries(data.messagesByUser)
    .map(([name, count]) => ({ name, messages: count }))
    .sort((a, b) => b.messages - a.messages)

  const hourlyActivityData = data.hourlyActivity.map((count, hour) => ({
    hour: `${hour}:00`,
    messages: count,
  }))

  const topWords = Object.entries(data.wordFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }))

  const sentimentData = Object.entries(data.sentimentByUser).map(([name, sentiment]) => ({
    name,
    positive: sentiment.positive,
    negative: sentiment.negative,
    neutral: sentiment.neutral,
  }))

  const COLORS = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#f97316", "#6366f1"]

  const pieChartData = messagesByUserData.slice(0, 6).map((entry, index) => ({
    ...entry,
    fill: PIE_COLORS[index % PIE_COLORS.length],
  }))

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-blue-500/10 p-3">
              <MessageSquare className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Messages</p>
              <p className="text-2xl font-bold">{data.totalMessages.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-purple-500/10 p-3">
              <Users className="h-6 w-6 text-purple-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Participants</p>
              <p className="text-2xl font-bold">{data.participants.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-pink-500/10 p-3">
              <TrendingUp className="h-6 w-6 text-pink-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Most Active</p>
              <p className="text-2xl font-bold truncate">
                {Object.entries(data.messagesByUser).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-orange-500/10 p-3">
              <Clock className="h-6 w-6 text-orange-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Peak Hour</p>
              <p className="text-2xl font-bold">{data.hourlyActivity.indexOf(Math.max(...data.hourlyActivity))}:00</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Messages by User */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Messages by User</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={messagesByUserData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="messages" fill="#3b82f6" radius={[8, 8, 0, 0]}>
              {messagesByUserData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Hourly Activity */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Activity by Hour</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={hourlyActivityData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="hour" className="text-xs" angle={-45} textAnchor="end" height={80} />
              <YAxis className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="messages" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Message Distribution Pie */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Message Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieChartData}
                dataKey="messages"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={(entry) => entry.name}
              />
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Top Words */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Most Used Words</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={topWords} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis type="number" className="text-xs" />
            <YAxis dataKey="word" type="category" className="text-xs" width={100} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="count" fill="#ec4899" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Sentiment Analysis */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Sentiment Analysis</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={sentimentData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Legend />
            <Bar dataKey="positive" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
            <Bar dataKey="neutral" stackId="a" fill="#6b7280" radius={[0, 0, 0, 0]} />
            <Bar dataKey="negative" stackId="a" fill="#ef4444" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Top Emojis */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Top Emoji Reactions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(data.emojisByUser)
            .slice(0, 6)
            .map(([user, emojis]) => {
              const topEmoji = Object.entries(emojis).sort((a, b) => b[1] - a[1])[0]
              const totalReactions = Object.values(emojis).reduce((sum, count) => sum + count, 0)
              return (
                <div key={user} className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                  <div className="text-3xl">{topEmoji?.[0] || "😊"}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user}</p>
                    <p className="text-sm text-muted-foreground">{totalReactions} reactions</p>
                  </div>
                </div>
              )
            })}
        </div>
      </Card>
    </div>
  )
}
