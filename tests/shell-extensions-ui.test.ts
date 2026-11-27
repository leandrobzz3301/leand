// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * La tienda de extensiones es un PANEL del layout (built-in), igual que en el
 * proyecto original: se registra como data, tiene su botón de ActivityBar y
 * los comandos la abren en su slot. El gestor local (.sef/.vsix) sigue siendo
 * una sección de Ajustes, sin duplicarse.
 *
 * Los ids se leen de sus fuentes únicas (constante del market y registry),
 * nunca de literales repetidos.
 */

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { VSCODE_KEYBINDING_COMMANDS } from '@shared/compatibility/vscode/keybindings/commands'

vi.stubGlobal('window', {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {}
})

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
const exists = (rel: string): boolean =>
  existsSync(new URL(`../${rel}`, import.meta.url))

describe('tienda como panel del layout', () => {
  it('se registra como panel built-in, resoluble por su id', async () => {
    const { MARKET_PANEL_ID } = await import('../src/renderer/src/features/market/panel')
    const { getPanel } = await import('../src/renderer/src/features/layout/registry')

    const entry = getPanel(MARKET_PANEL_ID)
    expect(entry).not.toBeNull()
    expect(entry?.id).toBe(MARKET_PANEL_ID)
    expect(typeof entry?.load).toBe('function')
    expect(entry?.title).toBeTypeOf('string')
    expect(entry?.title.length).toBeGreaterThan(0)
  })

  it('el panel built-in entra en la precarga junto con los de extensión', async () => {
    const { MARKET_PANEL_ID } = await import('../src/renderer/src/features/market/panel')
    const { getRegisteredPanels } = await import('../src/renderer/src/features/layout/registry')

    expect(getRegisteredPanels().some((entry) => entry.id === MARKET_PANEL_ID)).toBe(true)
  })

  it('NO se registra como extensión (no se puede desactivar ni desinstalar)', async () => {
    const { MARKET_PANEL_ID } = await import('../src/renderer/src/features/market/panel')
    const { ExtensionRegistry } = await import(
      '../src/renderer/src/services/extensions/registry'
    )

    expect(ExtensionRegistry.getPanel(MARKET_PANEL_ID)).toBeNull()
    expect(ExtensionRegistry.getExtension(MARKET_PANEL_ID)).toBeNull()
  })

  it('hay un botón de ActivityBar que abre ESE panel', async () => {
    const { MARKET_PANEL_ID } = await import('../src/renderer/src/features/market/panel')
    const { activityBarButtons } = await import(
      '../src/renderer/src/features/activitybar/registry'
    )

    const button = activityBarButtons.find((entry) => entry.panelId === MARKET_PANEL_ID)
    expect(button).toBeDefined()
    expect(button?.id).toBe(MARKET_PANEL_ID)
    expect(button?.side).toBe('left')
    expect(button?.target).toBe('left')
  })

  it('el panel compone provider + vista en un solo sitio, sin copiar la tienda', () => {
    const panel = src(
      'src/renderer/src/features/layout/panels/ExtensionsPanel/ExtensionsPanel.tsx'
    )
    expect(panel).toContain('<MarketProvider>')
    expect(panel).toContain('<MarketPanel />')
    expect(panel).not.toContain('SettingsSectionDef')
  })

  it('sus vistas internas viven en la toolbar del panel (no en Ajustes)', () => {
    const market = src('src/renderer/src/features/market/MarketPanel.tsx')
    expect(market).toContain('market.setTab(tab.id)')
    expect(market).toContain("market.tab === 'store'")
    expect(market).toContain("market.tab === 'installed'")
    expect(market).toContain("market.tab === 'mine'")
    expect(market).toContain("t('layout.panel.extensions')")
  })

  it('el feed usa los mismos modos de orden que el original', () => {
    const market = src('src/renderer/src/features/market/MarketPanel.tsx')
    for (const key of [
      'market.orden.top',
      'market.orden.nuevas',
      'market.orden.tendencia',
      'market.orden.relevancia',
      'market.orden.dias'
    ]) {
      expect(market).toContain(`t('${key}')`)
    }
    expect(market).toContain('market.setSort(id as MarketSort)')
    expect(market).toContain('market.setDays(')
  })

  it('el orden y la ventana de tendencia viajan al RPC', () => {
    const context = src('src/renderer/src/features/market/state/MarketContext.tsx')
    const service = src('src/main/market/service.ts')
    expect(context).toContain("useState<MarketSort>('top')")
    expect(context).toContain('useState(7)')
    expect(context).toContain('api.market.search({ query, category, limit: 60, sort, days })')
    expect(service).toContain('p_sort: req.sort ?? null')
    expect(service).toContain('p_days: req.days ?? 7')
  })

  it('los comandos abren el panel con el id derivado, no un modal', () => {
    const app = src('src/renderer/src/app/App.tsx')
    const vscode = src('src/renderer/src/services/extensions/vscodeCommands.ts')

    expect(app).toContain("openPanelTab('left', MARKET_PANEL_ID)")
    expect(vscode).toContain("openPanelTab('left', MARKET_PANEL_ID)")
    expect(vscode).toContain("query.includes('@ext:')")
  })

  it('el keybinding de VS Code para extensiones apunta al comando del shell', () => {
    const command = VSCODE_KEYBINDING_COMMANDS['workbench.view.extensions']
    expect(command).toBe('app.openExtensions')
    expect(src('src/renderer/src/app/App.tsx')).toContain(`id: '${command}'`)
  })
})

describe('gestor local: tab de Apariencia, no sección propia', () => {
  it('ya no está en el nav de Ajustes como sección independiente', async () => {
    const { SETTINGS_SECTIONS, isSettingsSectionId } = await import(
      '../src/renderer/src/features/settings/sections'
    )

    expect(SETTINGS_SECTIONS.some((entry) => entry.id === 'extensions')).toBe(false)
    expect(isSettingsSectionId('extensions')).toBe(false)
  })

  it('el nav queda con Temas y Extensiones, Atajos y Sistema', async () => {
    const { SETTINGS_SECTIONS } = await import('../src/renderer/src/features/settings/sections')

    expect(SETTINGS_SECTIONS.map((entry) => entry.id)).toEqual([
      'appearance',
      'shortcuts',
      'system'
    ])
    expect(SETTINGS_SECTIONS[0].label).toBe('Temas y Extensiones')
  })

  it('no quedan archivos del encabezado ni de las secciones de la tienda en Ajustes', () => {
    expect(exists('src/renderer/src/features/settings/sections/MarketSection')).toBe(false)
    expect(exists('src/renderer/src/features/settings/sections/MarketSection/MarketSection.tsx')).toBe(
      false
    )
  })

  it('el panel de la tienda sí existe como panel del layout', () => {
    expect(
      exists('src/renderer/src/features/layout/panels/ExtensionsPanel/ExtensionsPanel.tsx')
    ).toBe(true)
    expect(exists('src/renderer/src/features/activitybar/buttons/extensions/index.ts')).toBe(true)
  })

  it('el título del panel está traducido en ambos catálogos', async () => {
    const { catalogs } = await import('@shared/i18n/catalogs')
    for (const locale of ['es', 'en'] as const) {
      expect((catalogs[locale] as Record<string, string>)['layout.panel.extensions']).toBeTypeOf(
        'string'
      )
    }
  })
})
