import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Navigation from '../src/components/navigation'

test('the drawer releases the page at the font-relative desktop breakpoint', async () => {
  const user = userEvent.setup()
  render(
    <>
      <Navigation menuLinks={[{ name: 'Home', link: '/' }]} />
      <main id="main-content" />
    </>
  )

  const button = screen.getByRole('button', { name: 'Open menu' })
  const main = screen.getByRole('main')
  await user.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(main.inert).toBe(true)
  expect(document.documentElement.style.overflow).toBe('hidden')

  const desktop = window.matchMedia.mock.results.at(-1).value
  expect(desktop.media).toBe('(min-width: 64em)')
  const [, onChange] = desktop.addEventListener.mock.calls.find(([event]) => event === 'change')
  act(() => onChange({ matches: true }))

  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(main.inert).toBe(false)
  expect(document.documentElement.style.overflow).toBe('')
})
