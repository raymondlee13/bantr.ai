export function fixMessengerEncoding(obj: any): any {
  if (typeof obj === "string") {
    // Fix the double-encoded UTF-8 characters
    // Facebook exports UTF-8 as if it were Latin-1, so we need to reverse this
    try {
      // Convert the string to bytes as if it were Latin-1, then decode as UTF-8
      const bytes = new Uint8Array([...obj].map((char) => char.charCodeAt(0)))
      const decoder = new TextDecoder("utf-8")
      return decoder.decode(bytes)
    } catch {
      // If decoding fails, return the original string
      return obj
    }
  } else if (Array.isArray(obj)) {
    return obj.map((item) => fixMessengerEncoding(item))
  } else if (obj !== null && typeof obj === "object") {
    const fixed: any = {}
    for (const key in obj) {
      fixed[key] = fixMessengerEncoding(obj[key])
    }
    return fixed
  }
  return obj
}
