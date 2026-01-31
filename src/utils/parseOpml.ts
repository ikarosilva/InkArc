/**
 * Parse OPML XML and return list of feeds: { name, url }.
 * Handles nested <outline> elements; any outline with xmlUrl is treated as a feed.
 */
export interface OpmlFeed {
  name: string
  url: string
}

export function parseOpmlXml(xmlText: string): OpmlFeed[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlText, 'text/xml')
  const parseError = doc.querySelector('parsererror')
  if (parseError) throw new Error('Invalid OPML or XML')
  const feeds: OpmlFeed[] = []
  function collect(el: Element) {
    if (el.tagName.toLowerCase() === 'outline') {
      const xmlUrl = el.getAttribute('xmlurl') ?? el.getAttribute('xmlUrl')
      if (xmlUrl?.trim()) {
        const name =
          el.getAttribute('title')?.trim() ??
          el.getAttribute('text')?.trim() ??
          xmlUrl
        feeds.push({ name: name || 'Untitled feed', url: xmlUrl.trim() })
      }
      for (const child of el.children) collect(child)
    } else {
      for (const child of el.children) collect(child)
    }
  }
  collect(doc.documentElement)
  return feeds
}
