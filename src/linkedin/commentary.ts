const RESERVED = /[|{}@[\]()<>#\\*_~]/g
const HASHTAG = /(?<![\p{L}\p{M}\p{N}_&/])#([\p{L}\p{M}\p{N}_]*\p{L}[\p{L}\p{M}\p{N}_]*)/gu

const escape = (text: string) => text.replace(RESERVED, '\\$&')

/**
 * LinkedIn reads post text as its "little" format, where unescaped brackets and similar characters
 * are markup. Everything is escaped except hashtags, which become clickable.
 */
export function toCommentary(text: string): string {
  let result = ''
  let end = 0
  for (const match of text.matchAll(HASHTAG)) {
    result += `${escape(text.slice(end, match.index))}{hashtag|\\#|${escape(match[1])}}`
    end = match.index + match[0].length
  }
  return result + escape(text.slice(end))
}
