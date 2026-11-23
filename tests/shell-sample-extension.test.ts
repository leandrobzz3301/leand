import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../examples/mi-panel')

describe('sample extension for the empty shell', () => {
  it('declares a panel and an activity bar button, and nothing IDE-shaped', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(root, 'manifest.json'), 'utf8')
    ) as Record<string, any>

    expect(manifest.contributes.panels[0].id).toBe('mi-panel')
    expect(manifest.contributes.activityBar[0].panelId).toBe('mi-panel')
    expect(manifest.contributes.tools).toBeUndefined()
    expect(manifest.contributes.skills).toBeUndefined()
    expect(manifest.contributes.lspServers).toBeUndefined()
    expect(manifest.contributes.languages).toBeUndefined()
    expect(manifest.contributes.fileHandlers).toBeUndefined()
  })

  it('ships the contributed modules', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(root, 'manifest.json'), 'utf8')
    ) as Record<string, any>

    for (const path of [
      manifest.contributes.panels[0].component,
      manifest.contributes.activityBar[0].icon
    ]) {
      expect(existsSync(resolve(root, path))).toBe(true)
    }
  })
})
