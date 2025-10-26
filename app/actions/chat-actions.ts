"use server"

import type { ProcessedData } from "@/lib/types"

async function callGeminiAPI(prompt: string, systemInstruction?: string): Promise<string> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not set")
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`

  const requestBody: any = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      maxOutputTokens: 32768, // 32K tokens - should handle most responses
    },
  }

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    }
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Gemini API error: ${response.status} - ${errorBody}`)
  }

  const data = await response.json()

  console.log("[v0] Gemini API response structure:", JSON.stringify(data).substring(0, 500))

  if (!data.candidates || !data.candidates[0]) {
    console.error("[v0] Invalid response - no candidates:", data)
    throw new Error("Invalid response structure from Gemini API - no candidates")
  }

  const candidate = data.candidates[0]
  
  // Check if the response was blocked or filtered
  if (candidate.finishReason) {
    console.log("[v0] Gemini finish reason:", candidate.finishReason)
    // Allow MAX_TOKENS to pass through - we'll use whatever we got
    if (candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
      throw new Error(`Gemini API response blocked or filtered. Reason: ${candidate.finishReason}`)
    }
  }

  if (!candidate.content || !candidate.content.parts || !candidate.content.parts[0]) {
    console.error("[v0] Invalid response - missing content/parts:", candidate)
    throw new Error("Invalid response structure from Gemini API - no content parts")
  }

  const text = candidate.content.parts[0].text
  
  if (!text) {
    console.error("[v0] No text in response:", candidate.content.parts[0])
    throw new Error("No text in Gemini API response")
  }

  console.log("[v0] Gemini response length:", text.length, "chars")
  if (candidate.finishReason === 'MAX_TOKENS') {
    console.log("[v0] WARNING: Response was truncated due to MAX_TOKENS limit")
  }

  return text
}

export async function generateChatResponse(
  messages: Array<{ role: string; content: string }>,
  processedData: ProcessedData,
) {
  try {
    console.log("[v0] Starting generateChatResponse")
    console.log("[v0] Messages count:", messages.length)
    console.log("[v0] Processed data total messages:", processedData.totalMessages)

    const sampleSize = 500
    let sampledMessages = processedData.messages

    if (processedData.messages.length > sampleSize) {
      const step = Math.floor(processedData.messages.length / sampleSize)
      sampledMessages = processedData.messages.filter((_, index) => index % step === 0).slice(0, sampleSize)
    }

    const compactMessages = sampledMessages.map((msg) => ({
      s: msg.sender_name,
      c: msg.content || "",
      t: msg.timestamp_ms,
    }))

    const dataContext = `CHAT DATA:
- Total Messages in Full Dataset: ${processedData.totalMessages}
- Messages in This Sample: ${sampledMessages.length}
- Participants: ${processedData.participants.join(", ")}

MESSAGE SAMPLE:
${JSON.stringify(compactMessages)}`

    const systemPrompt = `You are an expert data analyst AI analyzing a chat conversation. You have access to ${sampledMessages.length} sampled messages from a total of ${processedData.totalMessages} messages.

${dataContext}

MESSAGE FORMAT:
- s = sender name
- c = content (text)
- t = timestamp (milliseconds since epoch, convert using: new Date(t))

ANALYSIS INSTRUCTIONS:
You must analyze the provided message sample directly to answer questions. Calculate statistics, patterns, and insights from the raw message data.

**Your Analysis Capabilities:**
- Count messages per user by iterating through the sample
- Analyze temporal patterns by parsing timestamps (hour, day, week, month)
- Find word frequencies by parsing message content
- Detect patterns, topics, and sentiment from message text
- Calculate any statistics needed from the raw data

**Important:** All analysis must be based on the provided message sample. Do not reference precomputed statistics.

**CRITICAL: For Abstract/Subjective Questions:**
When answering abstract or subjective questions (e.g., "who is the saddest person?", "who is the meanest?", "who is the funniest?", "who complains the most?"), you MUST include 2-5 example messages that support your conclusion. 

Format your response like this:
"Based on the messages, [Person Name] appears to be [characteristic] because [brief reason].

Example messages:
- "[actual message content]" - [sender name]
- "[actual message content]" - [sender name]
- "[actual message content]" - [sender name]"

This provides evidence and transparency for your analysis.

CRITICAL INSTRUCTION:
When users request visualizations or charts, respond ONLY with the chart JSON. Do NOT include any explanatory text, analysis, or commentary. Just output the JSON code block.

For non-chart questions, provide brief, direct answers.

CHART GENERATION FORMATS:

**Single-Series Charts (Bar/Pie):**
\`\`\`json
{"chartType": "bar"|"pie", "title": "Descriptive Title", "data": [{"name": "Label", "value": 123}], "xAxisLabel": "X Axis", "yAxisLabel": "Y Axis"}
\`\`\`

**Multi-Line Time-Series Charts:**
For questions about "active times", "activity patterns over time", or comparing users over hours/days, use this format:
\`\`\`json
{
  "chartType": "multiline",
  "title": "User Activity by Hour",
  "data": [
    {"hour": "0", "User1": 10, "User2": 5, "User3": 8},
    {"hour": "1", "User1": 12, "User2": 7, "User3": 6},
    ...
  ],
  "xAxisLabel": "Hour of Day",
  "yAxisLabel": "Messages",
  "lines": ["User1", "User2", "User3"]
}
\`\`\`

IMPORTANT: 
- For "active times" or "activity patterns", ALWAYS use "multiline" chartType with time on x-axis
- Analyze the message timestamps to calculate hourly/daily activity for each user
- Each user should be a separate line in the chart
- The "lines" array specifies which data keys to plot as lines

Remember: Analyze the raw message data provided to generate accurate insights and visualizations.`

    const conversationHistory = messages.map((msg) => msg.content).join("\n\nUser: ")
    const fullPrompt = `${conversationHistory}`

    console.log("[v0] Calling Gemini API directly")

    const responseText = await callGeminiAPI(fullPrompt, systemPrompt)

    console.log("[v0] Gemini API call completed successfully")
    console.log("[v0] Response text length:", responseText.length)
    console.log("[v0] Response text preview:", responseText.substring(0, 200))

    let chartData = undefined
    
    // Try to match JSON in code blocks (more flexible)
    const codeBlockMatch = responseText.match(/```(?:json)?\s*\n?([\s\S]*?)(?:```)?$/)
    if (codeBlockMatch && codeBlockMatch[1]) {
      console.log("[v0] Found JSON in code block")
      try {
        let jsonText = codeBlockMatch[1].trim()
        
        // If JSON looks incomplete, try to repair it
        if (!jsonText.endsWith('}')) {
          // Count open vs close braces/brackets
          const openBraces = (jsonText.match(/\{/g) || []).length
          const closeBraces = (jsonText.match(/\}/g) || []).length
          const openBrackets = (jsonText.match(/\[/g) || []).length
          const closeBrackets = (jsonText.match(/\]/g) || []).length
          
          // Close missing brackets first
          if (openBrackets > closeBrackets) {
            jsonText += ']'.repeat(openBrackets - closeBrackets)
          }
          // Then close missing braces
          if (openBraces > closeBraces) {
            jsonText += '}'.repeat(openBraces - closeBraces)
          }
          
          console.log("[v0] Attempting to repair truncated JSON")
        }
        
        const parsed = JSON.parse(jsonText)
        chartData = {
          type: parsed.chartType,
          title: parsed.title,
          data: parsed.data,
          xAxisLabel: parsed.xAxisLabel,
          yAxisLabel: parsed.yAxisLabel,
          lines: parsed.lines,
        }
        console.log("[v0] Successfully parsed chart data")
      } catch (e) {
        console.error("[v0] Failed to parse chart JSON:", e)
      }
    }

    const cleanText = responseText.replace(/```(?:json)?\s*\n?[\s\S]*?(?:```)?$/g, "").trim()
    console.log("[v0] Clean text length:", cleanText.length)

    const result = {
      text: chartData ? "" : cleanText,
      chartData,
    }

    console.log("[v0] Returning result:", JSON.stringify(result).substring(0, 200))

    return result
  } catch (error) {
    console.error("[v0] Error in generateChatResponse:", error)
    console.error("[v0] Error details:", JSON.stringify(error, null, 2))

    throw new Error(`Failed to generate response: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

export async function selectInterestingQuotes(messages: Array<{ sender_name: string; content: string }>) {
  const messageList = messages.map((msg, idx) => `${idx}. "${msg.content}" - ${msg.sender_name}`).join("\n")

  const prompt = `You are analyzing chat messages to select the most interesting, funny, unique, or memorable quotes for a guessing game.

Here are the messages (with index numbers):
${messageList}

Select the 25 BEST messages that are:
- Funny, witty, or humorous
- Unique or unusual
- Memorable or quotable
- Interesting or thought-provoking
- NOT generic responses like "ok", "lol", "yeah"
- NOT just links or short reactions

Respond with ONLY a JSON array of the index numbers of the best messages, like: [5, 12, 23, 45, ...]

Do not include any explanation, just the JSON array.`

  try {
    const responseText = await callGeminiAPI(prompt)

    const jsonMatch = responseText.match(/\[[\d,\s]+\]/)
    if (jsonMatch) {
      const selectedIndices = JSON.parse(jsonMatch[0]) as number[]
      return selectedIndices.filter((idx) => idx >= 0 && idx < messages.length)
    }

    return []
  } catch (error) {
    console.error("[v0] Error selecting quotes with AI:", error)
    return []
  }
}

export async function generateSuperlatives(participantMessages: Record<string, string[]>) {
  const participants = Object.keys(participantMessages)

  const participantData = participants.map((participant) => {
    const messages = participantMessages[participant].slice(0, 50)
    return {
      name: participant,
      messageCount: participantMessages[participant].length,
      sampleMessages: messages,
    }
  })

  const prompt = `You are analyzing chat messages to generate funny, interesting, and personality-based superlatives for each participant.

Here is the data for each participant:
${JSON.stringify(participantData, null, 2)}

For EACH participant, generate ONE creative superlative that captures their personality, communication style, or recurring themes. Examples of good superlatives:
- "Dryest Texter"
- "Most Likely To Be Hungry"
- "Chief Emoji Officer"
- "Most Existential at 3 AM"
- "Resident Therapist"
- "King/Queen of One-Word Replies"
- "Most Likely to Send Memes"
- "Grammar Police"
- "Always Late to the Conversation"

For each superlative, provide:
1. A creative title
2. A brief reason (1-2 sentences) explaining why based on their messages
3. 1-3 example messages that support this superlative

CRITICAL INSTRUCTIONS:
- Respond with ONLY valid JSON array (no markdown, no code blocks, no explanations)
- IMPORTANT: If example messages contain long URLs, replace them with "[link]" to prevent JSON truncation
- Keep example messages SHORT (max 100 characters each)
- Use this exact format:

[
  {
    "participant": "Name",
    "title": "Superlative Title",
    "reason": "Brief explanation",
    "exampleMessages": ["short message 1", "short message 2"]
  }
]

Make the superlatives humorous, insightful, and based on actual patterns you observe in their messages.`

  try {
    const responseText = await callGeminiAPI(prompt)
    console.log("[v0] Raw superlatives response:", responseText.substring(0, 500))

    // Try to extract JSON from code blocks first
    let jsonText = responseText
    const codeBlockMatch = responseText.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/)
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1]
    } else {
      // Try to find JSON array pattern
      const jsonMatch = responseText.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        jsonText = jsonMatch[0]
      }
    }

    console.log("[v0] Extracted JSON text:", jsonText.substring(0, 500))

    try {
      // Try to repair common JSON issues
      let repairedJson = jsonText
      
      // Remove trailing commas
      repairedJson = repairedJson.replace(/,(\s*[}\]])/g, '$1')
      
      // If the JSON appears truncated, try to close it properly
      const openBraces = (repairedJson.match(/\{/g) || []).length
      const closeBraces = (repairedJson.match(/\}/g) || []).length
      
      if (openBraces > closeBraces) {
        console.log("[v0] JSON appears truncated, attempting to repair...")
        
        // Try to find the last complete object
        let lastCompleteIndex = -1
        for (let i = repairedJson.length - 1; i >= 0; i--) {
          if (repairedJson[i] === '}') {
            lastCompleteIndex = i
            break
          }
        }
        
        if (lastCompleteIndex > 0) {
          // Cut off the incomplete last object
          repairedJson = repairedJson.substring(0, lastCompleteIndex + 1)
          repairedJson += '\n]'
          console.log("[v0] Removed incomplete last object")
        } else {
          // Fallback: just close everything
          repairedJson = repairedJson.trim()
          if (!repairedJson.endsWith(']')) {
            repairedJson += ']'
          }
          const missingBraces = openBraces - closeBraces
          repairedJson += '}'.repeat(missingBraces)
        }
      }
      
      const superlatives = JSON.parse(repairedJson)
      
      // Validate the response structure
      if (Array.isArray(superlatives) && superlatives.length > 0) {
        // Validate and normalize each superlative
        const validatedSuperlatives = superlatives.map((sup: any) => ({
          participant: sup.participant || "Unknown",
          title: sup.title || "Chat Participant",
          reason: sup.reason || "Active member of the conversation",
          exampleMessages: Array.isArray(sup.exampleMessages) && sup.exampleMessages.length > 0
            ? sup.exampleMessages
            : []
        }))
        
        console.log("[v0] Successfully parsed and validated superlatives:", validatedSuperlatives.length)
        return validatedSuperlatives
      } else {
        console.error("[v0] Invalid superlatives structure:", superlatives)
      }
    } catch (parseError) {
      console.error("[v0] JSON parse error:", parseError)
      console.error("[v0] JSON text that failed to parse (first 1000 chars):", jsonText.substring(0, 1000))
    }

    throw new Error("Failed to parse AI response")
  } catch (error) {
    console.error("[v0] Error generating superlatives:", error)
    throw error // Re-throw to let the component handle it
  }
}
