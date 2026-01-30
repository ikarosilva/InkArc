import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Feeds from './Feeds'

const FEED_ITEMS_KEY = 'inkarc-feed-items'
const FEED_READ_IDS_KEY = 'inkarc-feed-read-ids'

describe('Feeds', () => {
  beforeEach(() => {
    localStorage.removeItem(FEED_ITEMS_KEY)
    localStorage.removeItem(FEED_READ_IDS_KEY)
    vi.useFakeTimers()
  })

  it('Refresh adds the sample feed item and shows it in Updates', async () => {
    render(<Feeds />)

    expect(screen.getByText(/Click Refresh to fetch new publications/)).toBeInTheDocument()
    expect(screen.queryByText(/Sample feed item/)).not.toBeInTheDocument()

    const refreshBtn = screen.getByRole('button', { name: /Refresh/i })
    await userEvent.click(refreshBtn)

    expect(screen.getByRole('button', { name: /Refreshing/ })).toBeInTheDocument()

    vi.advanceTimersByTime(800)

    await expect(screen.findByText(/Sample feed item \(Refresh not connected\)/)).resolves.toBeInTheDocument()
    expect(screen.getByText(/Configure Channels to add RSS feeds/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Mark as read/i })).toBeInTheDocument()
  })

  it('Refresh button is disabled while refreshing', async () => {
    render(<Feeds />)
    const refreshBtn = screen.getByRole('button', { name: /Refresh/i })
    await userEvent.click(refreshBtn)
    expect(screen.getByRole('button', { name: /Refreshing/ })).toBeDisabled()
    vi.advanceTimersByTime(800)
    expect(screen.getByRole('button', { name: /Refresh/i })).not.toBeDisabled()
  })
})
