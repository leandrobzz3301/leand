// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * La sección Sistema sigue el mismo patrón modular que las demás secciones de
 * Ajustes: un componente registrado en `sections/index.ts`, sin literales
 * duplicados y sin hardcodeo en el modal. Acá se cubre ese contrato, el
 * traslado del idioma desde Apariencia y el cable de la preferencia de bandeja.
 */

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

// Importar el registry arrastra componentes que tocan el layout/dnd.
vi.stubGlobal('window', {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {}
})

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
const exists = (rel: string): boolean =>
  existsSync(new URL(`../${rel}`, import.meta.url))

describe('sección Sistema de Ajustes', () => {
  it('está registrada como una sección más, con id derivado del registry', async () => {
    const { SETTINGS_SECTIONS, isSettingsSectionId } = await import(
      '../src/renderer/src/features/settings/sections'
    )
    expect(SETTINGS_SECTIONS.map((entry) => entry.id)).toContain('system')
    expect(isSettingsSectionId('system')).toBe(true)
    // Sistema va arriba del todo y es la sección por defecto.
    expect(SETTINGS_SECTIONS[0].id).toBe('system')
  })

  it('sigue el patrón modular de las otras secciones', () => {
    const registry = src('src/renderer/src/features/settings/sections/index.ts')
    expect(registry).toContain("import { SystemSection } from './SystemSection'")
    expect(registry).toContain("section('system', 'settings.nav.system', 'settings', SystemSection)")

    expect(exists('src/renderer/src/features/settings/sections/SystemSection/index.ts')).toBe(true)
    expect(
      exists('src/renderer/src/features/settings/sections/SystemSection/SystemSection.tsx')
    ).toBe(true)
    expect(
      exists('src/renderer/src/features/settings/sections/SystemSection/SystemSection.module.css')
    ).toBe(true)
  })

  it('el idioma salió de Apariencia y vive en Sistema', () => {
    const appearance = src('src/renderer/src/features/settings/sections/AppearanceSection.tsx')
    expect(appearance).not.toContain('getLocalePreference')
    expect(appearance).not.toContain('setLocalePreference')
    expect(appearance).not.toContain('localePref')
    expect(appearance).not.toContain("t('appearance.language.label')")
    expect(appearance).toContain('APPEARANCE_VIEWS')
    expect(appearance).toContain('<SegmentedTabs')

    const system = src(
      'src/renderer/src/features/settings/sections/SystemSection/SystemSection.tsx'
    )
    expect(system).toContain('getLocalePreference')
    expect(system).toContain('setLocalePreference')
    expect(system).toContain('<SegmentedTabs')
    expect(system).toContain("t('appearance.language.label')")
  })

  it('Apariencia no muestra el aviso de temas ni el tema activo como texto', () => {
    const appearance = src('src/renderer/src/features/settings/sections/AppearanceSection.tsx')
    expect(appearance).not.toContain("t('appearance.hint')")
    expect(appearance).not.toContain('appearance.active.prefix')
    const themes = src(
      'src/renderer/src/features/settings/sections/ThemeBrowser/ThemeBrowser.tsx'
    )
    expect(themes).toContain('PillButton')
    expect(themes).toContain("t('appearance.font.none')")

    const css = src(
      'src/renderer/src/features/settings/sections/Explorer/Explorer.module.css'
    )
    // El explorador crece con el espacio disponible y scrollea por dentro.
    expect(css).toMatch(/\.browser\s*\{[^}]*flex:\s*1 1 auto/)
    expect(css).toMatch(/\.content\s*\{[^}]*overflow-y:\s*auto/)
    expect(css).not.toMatch(/\.browser\s*\{[^}]*max-height/)
    // El buscador es el campo: acciones dentro, a la derecha, y sin borde.
    expect(css).toMatch(/\.searchWrap\s*\{[^}]*align-items:\s*center/)
    expect(css).toMatch(/\.controlsRow\s*\{[^}]*flex-shrink:\s*0/)
    expect(css).toMatch(/\.searchInput\s*\{[^}]*border:\s*none/)
    expect(css).not.toMatch(/\.searchInput\s*\{[^}]*border:\s*1px/)
  })

  it('Acerca de muestra el logo del producto desde el componente compartido', () => {
    const info = src(
      'src/renderer/src/features/settings/sections/InfoSection/InfoSection.tsx'
    )
    const logo = src('src/renderer/src/components/ui/BrandLogo/BrandLogo.tsx')
    expect(info).toContain('BrandLogo')
    expect(info).toContain("from '@ui'")
    expect(info).toContain('<BrandLogo />')
    expect(info).not.toContain('leand-studio.svg')
    expect(logo).toContain('FileIconImage')
    expect(logo).toContain('logo/leand-studio.svg')
    expect(src('src/renderer/src/components/ui/index.ts')).toContain('BrandLogo')
  })

  it('todas las secciones comen del mismo cascarón de Ajustes', () => {
    const sections = [
      'AppearanceSection.tsx',
      'SystemSection/SystemSection.tsx',
      'ShortcutsSection/ShortcutsSection.tsx',
      'InfoSection/InfoSection.tsx',
      'LegalSection/LegalSection.tsx',
      'ExperimentalSection/ExperimentalSection.tsx'
    ]
    const cssFiles = [
      'ThemeBrowser/ThemeBrowser.module.css',
      'SystemSection/SystemSection.module.css',
      'ShortcutsSection/ShortcutsSection.module.css',
      'InfoSection/InfoSection.module.css',
      'LegalSection/LegalSection.module.css',
      'ExperimentalSection/ExperimentalSection.module.css'
    ]
    const root = 'src/renderer/src/features/settings/sections/'
    for (const section of sections) {
      expect(src(root + section), section).toContain('<SectionShell')
    }
    const shell = src(root + 'SectionShell/SectionShell.module.css')
    expect(shell).toMatch(/\.section\s*\{[^}]*padding:\s*var\(--space-4\)/)
    expect(shell).toMatch(/\.headerText h3\s*\{[^}]*font-size:\s*var\(--text-md\)/)
    for (const css of cssFiles) {
      expect(src(root + css), css).not.toContain('.headerText')
      expect(src(root + css), css).not.toMatch(/^\.section\s*\{/m)
    }
  })

  it('los temas incluidos se llaman "Predeterminada" desde el catálogo', () => {
    for (const [catalog, expected] of [
      ['es', 'Predeterminada'],
      ['en', 'Default']
    ] as const) {
      const raw = src(`src/shared/i18n/catalogs/${catalog}/settings.json`)
      const keys = JSON.parse(raw) as Record<string, string>
      expect(keys['settings.leand']).toBe(expected)
    }
    const appearance = src('src/renderer/src/features/settings/sections/AppearanceSection.tsx')
    expect(appearance).not.toContain('>Leand<')
  })

  it('el toggle de bandeja persiste y sincroniza al main por IPC', () => {
    const system = src(
      'src/renderer/src/features/settings/sections/SystemSection/SystemSection.tsx'
    )
    expect(system).toContain('ToggleSwitch')
    expect(system).toContain('persistHideOnClose(next)')
    expect(system).toContain('api.settings.setHideOnClose(next)')

    const schema = src('src/renderer/src/services/storage/schema.ts')
    expect(schema).toContain("SYSTEM_HIDE_ON_CLOSE: 'system.hideOnClose'")

    const contract = src('src/shared/settings.ts')
    expect(contract).toContain("setHideOnClose: 'settings:set-hide-on-close'")

    const main = src('src/main/settings.ts')
    expect(main).toContain('registerSettingsIpc')
    expect(main).toContain('createTray')
    expect(main).toContain('shouldHideOnClose')
  })

  it('el main oculta la ventana al cerrar y la muestra de nuevo desde la bandeja', () => {
    const mainWindow = src('src/main/windows/main-window.ts')
    expect(mainWindow).toContain("window.on('close'")
    expect(mainWindow).toContain('event.preventDefault()')
    expect(mainWindow).toContain('window.hide()')

    const tray = src('src/main/windows/tray.ts')
    expect(tray).toContain('new Tray(')
    expect(tray).toContain('settings.system.tray.show')
    expect(tray).toContain('settings.system.tray.quit')

    const index = src('src/main/index.ts')
    expect(index).toContain('registerSettingsIpc(showMainWindow, quitApp)')
    expect(index).toContain('if (!main.isVisible()) main.show()')
  })

  it('las claves nuevas existen en ambos catálogos', () => {
    for (const catalog of ['es', 'en']) {
      const raw = src(`src/shared/i18n/catalogs/${catalog}/settings.json`)
      const keys = JSON.parse(raw) as Record<string, string>
      for (const key of [
        'settings.nav.system',
        'settings.system.hint',
        'settings.system.tray.label',
        'settings.system.tray.hint',
        'settings.system.tray.show',
        'settings.system.tray.quit',
        'settings.system.tray.tooltip'
      ]) {
        expect(keys[key], `${catalog}:${key}`).toBeTruthy()
      }
    }
  })
})
