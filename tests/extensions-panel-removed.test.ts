// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * La tienda NO es un panel del layout. La gestión de extensiones vive en
 * Ajustes → Temas y Extensiones. Este test evita que vuelva a aparecer un
 * botón/panel huérfano, sin confundirlo con esa sección de Ajustes.
 */

import { existsSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getPanel, getRegisteredPanels } from '../src/renderer/src/features/layout/registry'
import { activityBarButtons } from '../src/renderer/src/features/activitybar/registry'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

describe('panel de Extensiones extirpado', () => {
  it('no hay panel ni botón de extensiones', () => {
    expect(getPanel('extensions')).toBeNull()
    expect(getRegisteredPanels().some((entry) => entry.id === 'extensions')).toBe(false)
    expect(activityBarButtons.some((entry) => entry.panelId === 'extensions')).toBe(false)
  })

  it('no quedan directorios del panel ni de la UI de tienda', () => {
    for (const rel of [
      'src/renderer/src/features/market',
      'src/renderer/src/features/layout/panels/ExtensionsPanel',
      'src/renderer/src/features/activitybar/buttons/extensions'
    ]) {
      expect(existsSync(new URL(`../${rel}`, import.meta.url))).toBe(false)
    }
  })

  it('no quedan comandos ni keybindings que apunten al panel', () => {
    expect(src('src/renderer/src/app/App.tsx')).not.toContain('app.openExtensions')
    expect(src('src/renderer/src/services/extensions/vscodeCommands.ts')).not.toContain('MARKET_PANEL_ID')
    expect(src('src/shared/compatibility/vscode/keybindings/commands.ts')).not.toContain('workbench.view.extensions')
  })

  it('los enlaces @ext: abren Ajustes, no un panel', () => {
    const vscode = src('src/renderer/src/services/extensions/vscodeCommands.ts')
    expect(vscode).toContain("openSettingsModal(query.includes('@ext:') ? 'appearance' : undefined)")
  })

  it('Ajustes → Temas y Extensiones sigue vivo, sin backend de tienda', () => {
    const sections = src('src/renderer/src/features/settings/sections/AppearanceSection.tsx')
    expect(sections).toContain("id: 'extensions'")
    expect(existsSync(new URL('../src/renderer/src/features/settings/sections/ExtensionBrowser.tsx', import.meta.url))).toBe(true)
    for (const rel of [
      'src/main/market/service.ts',
      'src/main/account/service.ts',
      'src/shared/market.ts'
    ]) {
      expect(existsSync(new URL(`../${rel}`, import.meta.url))).toBe(false)
    }
  })

  it('no quedan claves i18n huérfanas del panel', () => {
    for (const catalog of ['es', 'en']) {
      for (const [rel, key] of [['app.json', 'app.extensiones'], ['layout.json', 'layout.panel.extensions']] as const) {
        const data = JSON.parse(src(`src/shared/i18n/catalogs/${catalog}/${rel}`)) as Record<string, string>
        expect(data[key]).toBeUndefined()
      }
    }
  })
})
