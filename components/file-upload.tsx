"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Upload, FileJson, Sparkles, BarChart3, MessageSquare } from "lucide-react"
import type { ChatData } from "@/lib/types"
import { fixMessengerEncoding } from "@/lib/fix-encoding"

interface FileUploadProps {
  onDataLoaded: (data: ChatData) => void
}

export function FileUpload({ onDataLoaded }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [displayedText, setDisplayedText] = useState("")
  const [isTypingComplete, setIsTypingComplete] = useState(false)

  useEffect(() => {
    const text = "bantr.ai"
    let currentIndex = 0

    const typingInterval = setInterval(() => {
      if (currentIndex <= text.length) {
        setDisplayedText(text.slice(0, currentIndex))
        currentIndex++
      } else {
        setIsTypingComplete(true)
        clearInterval(typingInterval)
      }
    }, 150)

    return () => clearInterval(typingInterval)
  }, [])

  const handleFile = async (file: File) => {
    setError(null)

    if (!file.name.endsWith(".json")) {
      setError("Please upload a JSON file")
      return
    }

    try {
      const text = await file.text()
      const data = JSON.parse(text) as ChatData

      const fixedData = fixMessengerEncoding(data) as ChatData

      if (!fixedData.messages || !Array.isArray(fixedData.messages)) {
        throw new Error("Invalid chat data format")
      }

      onDataLoaded(fixedData)
    } catch (err) {
      setError("Failed to parse JSON file. Please check the format.")
      console.error(err)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            AI-Powered Chat Analytics
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-4 text-balance bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent min-h-[4rem] flex items-center justify-center">
            {displayedText}
            {!isTypingComplete && <span className="inline-block w-1 h-12 md:h-16 bg-primary ml-1 animate-pulse" />}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
            Upload your Messenger group chat and discover patterns, trends, and insights powered by AI
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-12">
          <Card className="p-6 border-primary/20">
            <div className="rounded-lg bg-primary/10 w-12 h-12 flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">AI-Powered Queries</h3>
            <p className="text-sm text-muted-foreground">
              Ask natural language questions and get instant insights about your conversations
            </p>
          </Card>
          <Card className="p-6 border-primary/20">
            <div className="rounded-lg bg-primary/10 w-12 h-12 flex items-center justify-center mb-4">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Visual Analytics</h3>
            <p className="text-sm text-muted-foreground">
              Beautiful charts and graphs showing activity patterns and engagement metrics
            </p>
          </Card>
          <Card className="p-6 border-primary/20">
            <div className="rounded-lg bg-primary/10 w-12 h-12 flex items-center justify-center mb-4">
              <MessageSquare className="h-6 w-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Deep Insights</h3>
            <p className="text-sm text-muted-foreground">
              Sentiment analysis, word frequency, and behavioral patterns at a glance
            </p>
          </Card>
        </div>

        <Card className="p-8 border-2">
          <div
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
              isDragging
                ? "border-primary bg-primary/5 scale-[1.02]"
                : "border-border hover:border-primary/50 hover:bg-accent/50"
            }`}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-full bg-primary/10 p-6">
                {isDragging ? (
                  <Upload className="h-10 w-10 text-primary animate-bounce" />
                ) : (
                  <FileJson className="h-10 w-10 text-primary" />
                )}
              </div>

              <div>
                <p className="text-xl font-semibold mb-2">
                  {isDragging ? "Drop your file here" : "Drag and drop your JSON file"}
                </p>
                <p className="text-muted-foreground">or click below to browse</p>
              </div>

              <label htmlFor="file-input">
                <Button size="lg" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    Choose File
                  </span>
                </Button>
              </label>
              <input id="file-input" type="file" accept=".json" onChange={handleFileInput} className="hidden" />
            </div>
          </div>

          {error && (
            <div className="mt-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive font-medium">{error}</p>
            </div>
          )}

          <div className="mt-8 text-sm text-muted-foreground">
            <p className="font-medium mb-3 text-foreground">Expected JSON format:</p>
            <pre className="bg-muted/50 p-4 rounded-lg text-xs overflow-x-auto border">
              {`{
  "participants": [{"name": "User1"}, {"name": "User2"}],
  "messages": [
    {
      "sender_name": "User1",
      "timestamp_ms": 1234567890000,
      "content": "Hello!",
      "reactions": [{"reaction": "❤️", "actor": "User2"}]
    }
  ]
}`}
            </pre>
          </div>
        </Card>
      </div>
    </div>
  )
}
