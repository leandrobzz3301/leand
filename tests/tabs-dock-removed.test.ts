// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * El modo "tabs acopladas" se extirpó: las tabs viven siempre en la barra
 * horizontal de su slot. Este test impide que vuelva a colarse.
 */

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

describe('modo tabs acopladas eliminado', () => {
  it('no quedan archivos del modo', () => {
    for (const rel of [
      'src/renderer/src/features/tabs/dock.ts',
      'src/renderer/src/features/layout/panels/TabsPanel/TabsPanel.tsx',
      'tests/tabs-dock.test.ts'
    ]) {
      expect(existsSync(new URL(`../${rel}`, import.meta.url))).toBe(false)
    }
  })

  it('ningún módulo vivo referencia el modo', () => {
    for (const rel of [
      'src/renderer/src/features/tabs/index.ts',
      'src/renderer/src/features/activitybar/ActivityBar.tsx',
      'src/renderer/src/features/layout/CommandsBridge.tsx',
      'src/renderer/src/features/layout/components/SplitView/SplitView.tsx',
      'src/renderer/src/features/layout/components/PanelLayout/SlotBody.tsx'
    ]) {
      expect(src(rel)).not.toMatch(/TabsDocked|tabs-docked|tabs\.toggleDocked|hideStrip/)
    }
  })

  it('no quedan claves i18n del modo', () => {
    for (const lang of ['es', 'en']) {
      const data = JSON.parse(
        src(`src/shared/i18n/catalogs/${lang}/layout.json`)
      ) as Record<string, string>
      for (const key of [
        'layout.panel.tabs',
        'layout.tabs.al.panel',
        'layout.tabs.arriba',
        'layout.tabs.ninguna'
      ]) {
        expect(data[key]).toBeUndefined()
      }
    }
  })
})
