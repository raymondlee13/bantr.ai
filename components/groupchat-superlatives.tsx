"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Trophy, Sparkles, Search, RotateCcw } from "lucide-react"
import type { ProcessedData } from "@/lib/types"
import { generateSuperlatives } from "@/app/actions/chat-actions"

interface Superlative {
  participant: string
  title: string
  reason: string
  exampleMessages: string[]
}

interface GroupchatSuperlativesProps {
  data: ProcessedData
}

export function GroupchatSuperlatives({ data }: GroupchatSuperlativesProps) {
  const [superlatives, setSuperlatives] = useState<Superlative[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const loadSuperlatives = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const MIN_MESSAGES = 10
      const activeParticipants = data.participants.filter(
        (participant) => (data.messagesByUser[participant] || 0) >= MIN_MESSAGES,
      )

      console.log("[v0] Active participants:", activeParticipants.length, "out of", data.participants.length)

      // Get messages for each active participant
      const participantMessages: Record<string, string[]> = {}

      activeParticipants.forEach((participant) => {
        participantMessages[participant] = data.messages
          .filter((msg) => msg.sender_name === participant && msg.content)
          .slice(0, 100) // Limit to 100 messages per person for AI analysis
          .map((msg) => msg.content!)
      })

      console.log(
        "[v0] Participant message counts:",
        Object.keys(participantMessages).map((p) => `${p}: ${participantMessages[p].length}`),
      )

      const result = await generateSuperlatives(participantMessages)
      console.log("[v0] Generated superlatives:", result.length)
      setSuperlatives(result)
      setIsLoading(false)
    } catch (err) {
      console.error("[v0] Error loading superlatives:", err)
      setError("Failed to generate superlatives. Please try again.")
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSuperlatives()
  }, [data])

  const filteredSuperlatives = superlatives.filter((sup) =>
    sup.participant.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  if (error) {
    return (
      <div className="max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-4 text-center">
          <Button onClick={loadSuperlatives}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="shadow-lg">
          <CardContent className="pt-12 pb-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium">AI is analyzing personalities...</p>
            <p className="text-sm text-muted-foreground mt-2">Generating superlatives for each participant</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Trophy className="h-8 w-8 text-yellow-500" />
          <h1 className="text-3xl md:text-4xl font-bold">Groupchat Superlatives</h1>
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <p className="text-muted-foreground">AI-generated personality awards based on chat analysis</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by participant name..."
          className="pl-10"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSuperlatives.map((superlative, index) => (
          <Card
            key={`${superlative.participant}-${index}`}
            className="overflow-hidden border-2 hover:border-primary/50 transition-all hover:shadow-lg hover:scale-[1.02] duration-200"
            style={{
              background: `linear-gradient(135deg, hsl(var(--card)) 0%, hsl(var(--card)) 100%)`,
            }}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <CardTitle className="text-lg mb-1">{superlative.participant}</CardTitle>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
                    <Trophy className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">{superlative.title}</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">{superlative.reason}</p>

              {superlative.exampleMessages.length > 0 && (
                <div className="space-y-2 pt-2 border-t">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Example Messages:
                  </p>
                  {superlative.exampleMessages.map((msg, msgIndex) => (
                    <div key={msgIndex} className="bg-muted/50 rounded-lg p-2 text-xs italic border border-muted">
                      "{msg}"
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSuperlatives.length === 0 && searchQuery && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No participants found matching "{searchQuery}"</p>
        </div>
      )}

      <div className="text-center pt-4">
        <Button onClick={loadSuperlatives} variant="outline">
          <RotateCcw className="mr-2 h-4 w-4" />
          Regenerate Superlatives
        </Button>
      </div>
    </div>
  )
}
