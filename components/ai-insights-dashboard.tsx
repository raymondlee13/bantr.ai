"use client"

import { useState, memo } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sparkles, Send, ChevronDown, ChevronUp, Loader2, BarChart3, MessageSquare } from "lucide-react"
import type { ProcessedData } from "@/lib/types"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { generateChatResponse } from "@/app/actions/chat-actions"

interface AIInsight {
  id: string
  query: string
  response: string
  timestamp: number
  chartData?: {
    type: "bar" | "line" | "pie" | "multiline"
    title: string
    data: Array<{ name: string; value: number; fill?: string; [key: string]: any }>
    xAxisLabel?: string
    yAxisLabel?: string
    lines?: string[]
  }
}

interface AIInsightsDashboardProps {
  data: ProcessedData
}

const CHART_COLORS = [
  "#FF00FF", // Bright magenta
  "#00FFFF", // Bright cyan
  "#FF0000", // Bright red
  "#00FF00", // Bright green
  "#FFFF00", // Bright yellow
  "#FF6600", // Bright orange
  "#9900FF", // Bright purple
  "#FF0099", // Bright pink
  "#00FF99", // Bright teal
  "#FF9900", // Bright amber
  "#0099FF", // Bright blue
  "#99FF00", // Bright lime
  "#FF0066", // Bright rose
  "#00FFCC", // Bright aqua
  "#FF3300", // Bright red-orange
]

const TOOLTIP_STYLE = {
  backgroundColor: "#1f1f2e",
  border: "1px solid #a78bfa",
  borderRadius: "8px",
}

const LEGEND_STYLE = { color: "#e5e7eb" }

const LINE_DOT_STYLE = { fill: "#ec4899", r: 4 }

const MULTILINE_DOT_STYLE = { r: 3 }

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={TOOLTIP_STYLE} className="p-2">
        <p style={{ color: "#ffffff", margin: 0, marginBottom: "4px", fontWeight: "bold" }}>{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: "#ffffff", margin: 0 }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

const ChartRenderer = memo(({ chartData }: { chartData: AIInsight["chartData"] }) => {
  if (!chartData) return null

  const { type, title, data, xAxisLabel, yAxisLabel, lines } = chartData

  const pieData =
    type === "pie"
      ? data.map((item, index) => ({
          ...item,
          fill: CHART_COLORS[index % CHART_COLORS.length],
        }))
      : data

  return (
    <div className="mt-4">
      <h4 className="text-sm font-semibold mb-3 text-white">{title}</h4>
      <ResponsiveContainer width="100%" height={300}>
        {type === "bar" && (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#6b7280" opacity={0.3} />
            <XAxis
              dataKey="name"
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                xAxisLabel ? { value: xAxisLabel, position: "insideBottom", offset: -5, fill: "#ffffff" } : undefined
              }
            />
            <YAxis
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                yAxisLabel ? { value: yAxisLabel, angle: -90, position: "insideLeft", fill: "#ffffff" } : undefined
              }
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" fill="#a78bfa" />
          </BarChart>
        )}
        {type === "line" && (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#6b7280" opacity={0.3} />
            <XAxis
              dataKey="name"
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                xAxisLabel ? { value: xAxisLabel, position: "insideBottom", offset: -5, fill: "#ffffff" } : undefined
              }
            />
            <YAxis
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                yAxisLabel ? { value: yAxisLabel, angle: -90, position: "insideLeft", fill: "#ffffff" } : undefined
              }
            />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="value" stroke="#a78bfa" strokeWidth={3} dot={LINE_DOT_STYLE} />
          </LineChart>
        )}
        {type === "multiline" && lines && (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#6b7280" opacity={0.3} />
            <XAxis
              dataKey={Object.keys(data[0] || {}).find((key) => !lines.includes(key)) || "name"}
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                xAxisLabel ? { value: xAxisLabel, position: "insideBottom", offset: -5, fill: "#ffffff" } : undefined
              }
            />
            <YAxis
              stroke="#ffffff"
              tick={{ fill: "#ffffff" }}
              label={
                yAxisLabel ? { value: yAxisLabel, angle: -90, position: "insideLeft", fill: "#ffffff" } : undefined
              }
            />
            <Tooltip content={<CustomTooltip />} />
            {lines.length <= 10 && <Legend wrapperStyle={LEGEND_STYLE} />}
            {lines.map((line, index) => (
              <Line
                key={line}
                type="monotone"
                dataKey={line}
                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                strokeWidth={2}
                dot={MULTILINE_DOT_STYLE}
                name={line}
              />
            ))}
          </LineChart>
        )}
        {type === "pie" && (
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={pieData.length <= 10 ? ({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%` : false}
              labelLine={pieData.length <= 10}
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.fill || CHART_COLORS[index % CHART_COLORS.length]}
                  stroke={entry.fill || CHART_COLORS[index % CHART_COLORS.length]}
                  strokeWidth={1}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            {pieData.length <= 10 && <Legend wrapperStyle={{ color: "#ffffff" }} />}
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  )
})

ChartRenderer.displayName = "ChartRenderer"

export function AIInsightsDashboard({ data }: AIInsightsDashboardProps) {
  const [insights, setInsights] = useState<AIInsight[]>([])
  const [openInsights, setOpenInsights] = useState<Set<string>>(new Set())
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([])

  const suggestedQuestions = [
    "Show me a chart of messages by user",
    "Compare the activity levels of all participants",
    "What are the peak activity hours?",
    "Show me the sentiment breakdown",
  ]

  const handleSubmit = async (questionText?: string) => {
    const question = questionText || input
    if (!question.trim() || isLoading) return

    setIsLoading(true)
    const newMessages = [...messages, { role: "user", content: question }]
    setMessages(newMessages)

    if (!questionText) {
      setInput("")
    }

    try {
      const result = await generateChatResponse(newMessages, data)

      const newInsight: AIInsight = {
        id: Date.now().toString(),
        query: question,
        response: result.text,
        timestamp: Date.now(),
        chartData: result.chartData,
      }

      setInsights((prev) => [newInsight, ...prev])
      setOpenInsights((prev) => new Set([...prev, newInsight.id]))
      setMessages([...newMessages, { role: "assistant", content: result.text }])
    } catch (error) {
      console.error("[v0] Error generating chat response:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleInsight = (id: string) => {
    setOpenInsights((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 md:p-8 border-2 border-primary bg-card shadow-lg shadow-primary/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-full bg-primary/20 p-2">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Ask AI About Your Chat</h2>
            <p className="text-sm text-muted-foreground">
              Get instant insights and visualizations from your  data
            </p>
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="Ask anything about your chat... (e.g., 'Show me a chart of messages by user')"
            className="flex-1 h-12 text-base"
            disabled={isLoading}
          />
          <Button onClick={() => handleSubmit()} disabled={isLoading || !input.trim()} size="lg" className="px-6">
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {suggestedQuestions.map((question) => (
            <Button
              key={question}
              variant="outline"
              size="sm"
              onClick={() => {
                setInput(question)
                handleSubmit(question)
              }}
              disabled={isLoading}
              className="text-xs"
            >
              {question}
            </Button>
          ))}
        </div>
      </Card>

      {insights.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Insights ({insights.length})
          </h3>
          {insights.map((insight) => (
            <Collapsible
              key={insight.id}
              open={openInsights.has(insight.id)}
              onOpenChange={() => toggleInsight(insight.id)}
            >
              <Card className="overflow-hidden border-primary/20">
                <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-accent/50 transition-colors">
                  <div className="flex items-start gap-3 flex-1 text-left">
                    <div className="rounded-full bg-primary/10 p-1.5 mt-0.5">
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm md:text-base">{insight.query}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(insight.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  {openInsights.has(insight.id) ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  )}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4 pt-0 border-t bg-muted/30">
                    {insight.response && insight.response.length > 0 && (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap mb-4">{insight.response}</p>
                    )}
                    {insight.chartData && <ChartRenderer chartData={insight.chartData} />}
                  </div>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          ))}
        </div>
      )}

      <Collapsible open={showAnalytics} onOpenChange={setShowAnalytics}>
        <Card className="overflow-hidden">
          <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-accent/50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-lg">Standard Analytics</h3>
                <p className="text-sm text-muted-foreground">View detailed charts and statistics</p>
              </div>
            </div>
            {showAnalytics ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="border-t">
              <AnalyticsDashboard data={data} />
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  )
}
