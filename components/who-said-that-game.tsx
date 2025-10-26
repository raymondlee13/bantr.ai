"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RotateCcw, SkipForward, ArrowRight, Trophy, Flame, Target, Loader2, PartyPopper } from "lucide-react"
import type { ProcessedData, Message } from "@/lib/types"
import { selectInterestingQuotes } from "@/app/actions/chat-actions"

interface GameState {
  score: number
  round: number
  streak: number
  currentMessage: Message | null
  options: string[]
  correctAnswer: string
  hasGuessed: boolean
  wasCorrect: boolean | null
}

interface WhoSaidThatGameProps {
  data: ProcessedData
}

export function WhoSaidThatGame({ data }: WhoSaidThatGameProps) {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    round: 1,
    streak: 0,
    currentMessage: null,
    options: [],
    correctAnswer: "",
    hasGuessed: false,
    wasCorrect: null,
  })
  const [error, setError] = useState<string | null>(null)
  const [interestingMessages, setInterestingMessages] = useState<Message[]>([])
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(true)
  const [usedMessageIndices, setUsedMessageIndices] = useState<Set<number>>(new Set())
  const [gameComplete, setGameComplete] = useState(false)

  const loadInterestingQuotes = async () => {
    try {
      setIsLoadingQuotes(true)

      const candidateMessages = data.messages.filter((msg) => {
        if (!msg.content) return false
        const content = msg.content.trim()
        if (content.length < 15) return false
        if (/^https?:\/\//.test(content)) return false
        if (/^[\u{1F300}-\u{1F9FF}]+$/u.test(content)) return false
        if (/voted for .* in the poll/i.test(content)) return false
        if (/created a poll/i.test(content)) return false
        if (/named the group/i.test(content)) return false
        if (/added .* to the group/i.test(content)) return false
        if (/removed .* from the group/i.test(content)) return false
        if (/changed the group photo/i.test(content)) return false
        if (/set the nickname/i.test(content)) return false
        if (/started a call/i.test(content)) return false
        if (/joined the video chat/i.test(content)) return false
        return true
      })

      if (candidateMessages.length === 0) {
        setError("No suitable messages found in the chat data.")
        setIsLoadingQuotes(false)
        return
      }

      const sampleSize = Math.min(200, candidateMessages.length)
      const sampledForAI = candidateMessages.sort(() => Math.random() - 0.5).slice(0, sampleSize)

      const selectedIndices = await selectInterestingQuotes(
        sampledForAI.map((msg) => ({
          sender_name: msg.sender_name,
          content: msg.content || "",
        })),
      )

      if (selectedIndices.length > 0) {
        const selected = selectedIndices.map((idx) => sampledForAI[idx]).filter(Boolean)

        // If AI returned fewer than 25, supplement with random messages
        if (selected.length < 25) {
          const usedIndices = new Set(selectedIndices)
          const remainingMessages = sampledForAI.filter((_, idx) => !usedIndices.has(idx))
          const additionalNeeded = 25 - selected.length
          const additional = remainingMessages.sort(() => Math.random() - 0.5).slice(0, additionalNeeded)
          setInterestingMessages([...selected, ...additional])
        } else {
          setInterestingMessages(selected.slice(0, 25))
        }
      } else {
        // Fallback: ensure exactly 25 random messages
        setInterestingMessages(candidateMessages.sort(() => Math.random() - 0.5).slice(0, 25))
      }

      setIsLoadingQuotes(false)
    } catch (err) {
      console.error("[v0] Error loading interesting quotes:", err)
      const candidateMessages = data.messages.filter((msg) => {
        if (!msg.content) return false
        const content = msg.content.trim()
        if (content.length < 15) return false
        if (/^https?:\/\//.test(content)) return false
        if (/^[\u{1F300}-\u{1F9FF}]+$/u.test(content)) return false
        if (/voted for .* in the poll/i.test(content)) return false
        if (/created a poll/i.test(content)) return false
        if (/named the group/i.test(content)) return false
        if (/added .* to the group/i.test(content)) return false
        if (/removed .* from the group/i.test(content)) return false
        if (/changed the group photo/i.test(content)) return false
        if (/set the nickname/i.test(content)) return false
        if (/started a call/i.test(content)) return false
        if (/joined the video chat/i.test(content)) return false
        return true
      })
      setInterestingMessages(candidateMessages.sort(() => Math.random() - 0.5).slice(0, 25))
      setIsLoadingQuotes(false)
    }
  }

  useEffect(() => {
    loadInterestingQuotes()
  }, [data])

  const generateRound = () => {
    try {
      if (interestingMessages.length === 0) {
        setError("No suitable messages found in the chat data.")
        return
      }

      if (data.participants.length < 2) {
        setError("Need at least 2 participants to play the game.")
        return
      }

      const availableIndices = interestingMessages
        .map((_, index) => index)
        .filter((index) => !usedMessageIndices.has(index))

      if (availableIndices.length === 0) {
        setGameComplete(true)
        return
      }

      const randomAvailableIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)]
      const randomMessage = interestingMessages[randomAvailableIndex]
      const correctAuthor = randomMessage.sender_name

      setUsedMessageIndices((prev) => new Set(prev).add(randomAvailableIndex))

      const otherParticipants = data.participants.filter((p) => p !== correctAuthor)
      const shuffled = [...otherParticipants].sort(() => Math.random() - 0.5)
      const wrongOptions = shuffled.slice(0, Math.min(3, otherParticipants.length))

      while (wrongOptions.length < 3 && data.participants.length >= 2) {
        wrongOptions.push(otherParticipants[Math.floor(Math.random() * otherParticipants.length)])
      }

      const allOptions = [correctAuthor, ...wrongOptions].sort(() => Math.random() - 0.5)

      setGameState((prev) => ({
        ...prev,
        currentMessage: randomMessage,
        options: allOptions,
        correctAnswer: correctAuthor,
        hasGuessed: false,
        wasCorrect: null,
      }))
      setError(null)
    } catch (err) {
      setError("Failed to generate round. Please try again.")
      console.error("[v0] Error generating round:", err)
    }
  }

  useEffect(() => {
    if (!isLoadingQuotes && interestingMessages.length > 0) {
      generateRound()
    }
  }, [isLoadingQuotes, interestingMessages])

  const handleGuess = (selectedAuthor: string) => {
    if (gameState.hasGuessed) return

    const isCorrect = selectedAuthor === gameState.correctAnswer
    setGameState((prev) => ({
      ...prev,
      hasGuessed: true,
      wasCorrect: isCorrect,
      score: isCorrect ? prev.score + 1 : prev.score,
      streak: isCorrect ? prev.streak + 1 : 0,
    }))
  }

  const handleNext = () => {
    setGameState((prev) => ({
      ...prev,
      round: prev.round + 1,
    }))
    generateRound()
  }

  const handleSkip = () => {
    setGameState((prev) => ({
      ...prev,
      round: prev.round + 1,
      streak: 0,
    }))
    generateRound()
  }

  const handleReset = async () => {
    setGameState({
      score: 0,
      round: 1,
      streak: 0,
      currentMessage: null,
      options: [],
      correctAnswer: "",
      hasGuessed: false,
      wasCorrect: null,
    })
    setUsedMessageIndices(new Set())
    setGameComplete(false)
    await loadInterestingQuotes()
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-4 text-center">
          <Button onClick={() => window.location.reload()}>Upload New Data</Button>
        </div>
      </div>
    )
  }

  if (isLoadingQuotes) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-lg">
          <CardContent className="pt-12 pb-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium">AI is selecting the best quotes...</p>
            <p className="text-sm text-muted-foreground mt-2">This will only take a moment</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameComplete) {
    const percentage =
      interestingMessages.length > 0 ? Math.round((gameState.score / interestingMessages.length) * 100) : 0
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-lg">
          <CardContent className="pt-12 pb-12 text-center space-y-6">
            <PartyPopper className="h-16 w-16 mx-auto text-primary" />
            <div>
              <h2 className="text-3xl font-bold mb-2">Game Complete!</h2>
              <p className="text-muted-foreground">You've answered all {interestingMessages.length} questions</p>
            </div>
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm text-muted-foreground mb-1">Final Score</div>
                  <div className="text-3xl font-bold">
                    {gameState.score}/{interestingMessages.length}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-sm text-muted-foreground mb-1">Accuracy</div>
                  <div className="text-3xl font-bold">{percentage}%</div>
                </CardContent>
              </Card>
            </div>
            <Button onClick={handleReset} size="lg" className="mt-4">
              <RotateCcw className="mr-2 h-4 w-4" />
              Play Again with New Quotes
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6 text-center">
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Who Said That?</h1>
        <p className="text-muted-foreground">
          Guess who wrote each message • Question {gameState.round} of {interestingMessages.length}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Trophy className="h-4 w-4 text-yellow-500" />
              <span className="text-sm text-muted-foreground">Score</span>
            </div>
            <div className="text-2xl font-bold">{gameState.score}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Target className="h-4 w-4 text-blue-500" />
              <span className="text-sm text-muted-foreground">Round</span>
            </div>
            <div className="text-2xl font-bold">{gameState.round}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Flame className="h-4 w-4 text-orange-500" />
              <span className="text-sm text-muted-foreground">Streak</span>
            </div>
            <div className="text-2xl font-bold">{gameState.streak}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-center">Who said this?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted/50 rounded-lg p-6 min-h-[120px] flex items-center justify-center">
            <blockquote className="text-lg md:text-xl text-center italic">
              "{gameState.currentMessage?.content}"
            </blockquote>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {gameState.options.map((author) => {
              const isCorrect = author === gameState.correctAnswer
              const isSelected = gameState.hasGuessed
              const showCorrect = gameState.hasGuessed && isCorrect
              const showWrong = gameState.hasGuessed && !isCorrect && gameState.wasCorrect === false

              return (
                <Button
                  key={author}
                  onClick={() => handleGuess(author)}
                  disabled={gameState.hasGuessed}
                  variant={showCorrect ? "default" : showWrong ? "outline" : "outline"}
                  className={`h-auto py-4 text-base ${
                    showCorrect
                      ? "bg-green-500 hover:bg-green-600 text-white border-green-600"
                      : showWrong
                        ? "opacity-50"
                        : ""
                  }`}
                >
                  {author}
                </Button>
              )
            })}
          </div>

          {gameState.hasGuessed && (
            <div className="text-center space-y-2">
              <div className={`text-lg font-semibold ${gameState.wasCorrect ? "text-green-500" : "text-red-500"}`}>
                {gameState.wasCorrect ? "✓ Correct!" : "✗ Wrong!"}
              </div>
              <div className="text-muted-foreground">
                The correct answer was: <span className="font-semibold text-foreground">{gameState.correctAnswer}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            {gameState.hasGuessed ? (
              <Button onClick={handleNext} className="flex-1" size="lg">
                Next Round
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSkip} variant="outline" className="flex-1 bg-transparent" size="lg">
                Skip
                <SkipForward className="ml-2 h-4 w-4" />
              </Button>
            )}
            <Button onClick={handleReset} variant="outline" size="lg">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 text-center text-sm text-muted-foreground">
        <p>Select the person you think wrote the message above.</p>
        <p>Build your streak by getting multiple answers correct in a row!</p>
      </div>
    </div>
  )
}
