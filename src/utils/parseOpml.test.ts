/**
 * @vitest-environment happy-dom
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { parseOpmlXml } from './parseOpml'

const __dirname = dirname(fileURLToPath(import.meta.url))

describe('parseOpmlXml', () => {
  it('parses Feedly-style OPML with nested outlines and xmlUrl', () => {
    const xml = readFileSync(join(__dirname, '__fixtures__', 'feedly-opml.xml'), 'utf-8')
    const feeds = parseOpmlXml(xml)
    expect(feeds).toHaveLength(3)
    expect(feeds[0]).toEqual({ name: 'DeepMind', url: 'https://deepmind.com/blog/feed/basic/' })
    expect(feeds[1]).toEqual({ name: 'NeurIPS Blog', url: 'https://blog.neurips.cc/feed/' })
    expect(feeds[2]).toEqual({ name: 'PhysioNet News', url: 'http://www.physionet.org/feed.xml' })
  })

  it('returns empty array for OPML with no xmlUrl outlines', () => {
    const xml = '<opml><body><outline text="Folder" title="Folder"/></body></opml>'
    const feeds = parseOpmlXml(xml)
    expect(feeds).toEqual([])
  })

  it('throws on invalid XML', () => {
    expect(() => parseOpmlXml('<not valid')).toThrow('Invalid OPML or XML')
  })

  it('parses full Feedly export (same structure as feedly-c2faa1ee-...opml.xml)', () => {
    const xml = readFileSync(join(__dirname, '__fixtures__', 'feedly-full.opml.xml'), 'utf-8')
    const feeds = parseOpmlXml(xml)
    expect(feeds).toHaveLength(32)
    expect(feeds[0].url).toBe('https://deepmind.com/blog/feed/basic/')
    expect(feeds[feeds.length - 1].url).toBe('http://www.physionet.org/feed.xml')
  })
})
