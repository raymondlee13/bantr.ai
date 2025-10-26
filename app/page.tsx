"use client"

import { useState } from "react"
import { FileUpload } from "@/components/file-upload"
import { AIInsightsDashboard } from "@/components/ai-insights-dashboard"
import { WhoSaidThatGame } from "@/components/who-said-that-game"
import { GroupchatSuperlatives } from "@/components/groupchat-superlatives"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, Gamepad2, ArrowLeft, Trophy } from "lucide-react"
import type { ChatData, ProcessedData } from "@/lib/types"
import { processChatData } from "@/lib/process-chat"

export default function Home() {
  const [chatData, setChatData] = useState<ChatData | null>(null)
  const [processedData, setProcessedData] = useState<ProcessedData | null>(null)
  const [view, setView] = useState<"analytics" | "game" | "superlatives">("analytics")

  const handleDataLoaded = (data: ChatData) => {
    setChatData(data)
    const processed = processChatData(data)
    setProcessedData(processed)
  }

  const handleReset = () => {
    setChatData(null)
    setProcessedData(null)
    setView("analytics")
  }

  if (!chatData || !processedData) {
    return <FileUpload onDataLoaded={handleDataLoaded} />
  }

  if (view === "game") {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <Button variant="outline" onClick={() => setView("analytics")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Analytics
            </Button>
          </div>
          <WhoSaidThatGame data={processedData} />
        </div>
      </div>
    )
  }

  if (view === "superlatives") {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <Button variant="outline" onClick={() => setView("analytics")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Analytics
            </Button>
          </div>
          <GroupchatSuperlatives data={processedData} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Group Chat Analysis</h1>
            <p className="text-muted-foreground">
              Analyzing {processedData.totalMessages.toLocaleString()} messages from {processedData.participants.length}{" "}
              participants
            </p>
          </div>
          <Button variant="outline" onClick={handleReset}>
            <Upload className="h-4 w-4 mr-2" />
            New Upload
          </Button>
        </div>

        <AIInsightsDashboard data={processedData} />

        <Card
          className="mt-8 shadow-lg border-2 hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => setView("game")}
        >
          <CardContent className="p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <Gamepad2 className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-1">Who Said That?</h2>
                  <p className="text-muted-foreground">Test your knowledge of who wrote what in this chat</p>
                </div>
              </div>
              <Button size="lg">Play Game</Button>
            </div>
          </CardContent>
        </Card>

        <Card
          className="mt-8 shadow-lg border-2 hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => setView("superlatives")}
        >
          <CardContent className="p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <Trophy className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-1">Groupchat Superlatives</h2>
                  <p className="text-muted-foreground">AI-generated personality awards for each participant</p>
                </div>
              </div>
              <Button size="lg">View Awards</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
