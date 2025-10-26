export interface Message {
  sender_name: string
  timestamp_ms: number
  content?: string
  reactions?: Array<{
    reaction: string
    actor: string
  }>
  type?: string
}

export interface ChatData {
  participants: Array<{
    name: string
  }>
  messages: Message[]
  title?: string
}

export interface ProcessedData {
  totalMessages: number
  participants: string[]
  messagesByUser: Record<string, number>
  emojisByUser: Record<string, Record<string, number>>
  hourlyActivity: number[]
  wordFrequency: Record<string, number>
  sentimentByUser: Record<string, { positive: number; negative: number; neutral: number }>
  messages: Message[]
}
