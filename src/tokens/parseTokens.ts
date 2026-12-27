export interface Token {
  name: string
  value: string
}

/** Reads custom properties out of a stylesheet, so the library can never drift from the CSS. */
export function parseTokens(css: string): Token[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return [...withoutComments.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => ({
    name: name!,
    value: value!.trim(),
  }))
}

export const withPrefix = (tokens: Token[], ...prefixes: string[]) =>
  tokens.filter((token) => prefixes.some((prefix) => token.name.startsWith(prefix)))
