import type { ChatData, ProcessedData, Message } from "./types"

export function processChatData(data: ChatData): ProcessedData {
  const messagesByUser: Record<string, number> = {}
  const emojisByUser: Record<string, Record<string, number>> = {}
  const hourlyActivity: number[] = new Array(24).fill(0)
  const wordFrequency: Record<string, number> = {}
  const sentimentByUser: Record<string, { positive: number; negative: number; neutral: number }> = {}

  // Process each message
  data.messages.forEach((message: Message) => {
    const sender = message.sender_name

    // Count messages by user
    messagesByUser[sender] = (messagesByUser[sender] || 0) + 1

    // Initialize sentiment tracking
    if (!sentimentByUser[sender]) {
      sentimentByUser[sender] = { positive: 0, negative: 0, neutral: 0 }
    }

    // Process message content
    if (message.content) {
      // Word frequency
      const words = message.content.toLowerCase().match(/\b\w+\b/g) || []
      words.forEach((word) => {
        if (word.length > 3) {
          // Filter out short words
          wordFrequency[word] = (wordFrequency[word] || 0) + 1
        }
      })

      // Basic sentiment analysis
      const positiveWords = ["love", "great", "good", "awesome", "happy", "yes", "haha", "lol", "nice", "thanks"]
      const negativeWords = ["hate", "bad", "terrible", "sad", "no", "angry", "annoying", "worst"]

      const lowerContent = message.content.toLowerCase()
      const hasPositive = positiveWords.some((word) => lowerContent.includes(word))
      const hasNegative = negativeWords.some((word) => lowerContent.includes(word))

      if (hasPositive && !hasNegative) {
        sentimentByUser[sender].positive++
      } else if (hasNegative && !hasPositive) {
        sentimentByUser[sender].negative++
      } else {
        sentimentByUser[sender].neutral++
      }
    }

    // Process reactions (emojis)
    if (message.reactions) {
      message.reactions.forEach((reaction) => {
        if (!emojisByUser[reaction.actor]) {
          emojisByUser[reaction.actor] = {}
        }
        emojisByUser[reaction.actor][reaction.reaction] = (emojisByUser[reaction.actor][reaction.reaction] || 0) + 1
      })
    }

    // Hourly activity
    const hour = new Date(message.timestamp_ms).getHours()
    hourlyActivity[hour]++
  })

  return {
    totalMessages: data.messages.length,
    participants: data.participants.map((p) => p.name),
    messagesByUser,
    emojisByUser,
    hourlyActivity,
    wordFrequency,
    sentimentByUser,
    messages: data.messages,
  }
}
