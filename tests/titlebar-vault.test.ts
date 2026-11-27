// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Widget de vault de la titlebar: historial de carpetas, navegación ‹ › y
 * selector nativo. En Leand la carpeta se publica como raíz de extensiones.
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const W = 'src/renderer/src/features/titlebar/widgets/vault/VaultWidget.tsx'
const H = 'src/renderer/src/features/titlebar/widgets/vault/VaultHistoryPanel.tsx'
const S = 'src/renderer/src/services/vault'

describe('widget de vault', () => {
  it('está registrado con lazy loading en el registry de la titlebar', () => {
    const registry = src('src/renderer/src/features/titlebar/widgets/registry.ts')
    expect(registry).toContain("import { lazy")
    expect(registry).toContain('vaults: {')
    expect(registry).toContain("import('./vault/VaultWidget')")
    expect(registry).toContain("t('titlebar.vaults')")
  })

  it('el widget usa el historial real y el nombre de la carpeta', () => {
    const widget = src(W)
    expect(widget).toContain("from '@services/vault'")
    expect(widget).toContain('getActiveVault()')
    expect(widget).toContain('prevVault(current)')
    expect(widget).toContain('nextVault(current)')
    expect(widget).toContain('baseNameOf(current)')
    expect(widget).toContain('showAnchoredModal')
    expect(widget).toContain('openFolder()')
    expect(widget).not.toContain('workspace')
  })

  it('el historial persiste bajo el prefijo de Leand y publica la raíz', () => {
    const history = src(`${S}/history.ts`)
    expect(history).toContain('leand:vaults-history')
    expect(history).toContain('leand:vault-root')
    // El vault activo se persiste para sobrevivir al reinicio (lo lee el gate).
    expect(history).toContain('writeStorage(ROOT_KEY, clean)')
    expect(history).toContain("window.addEventListener('vault-changed'")
    const root = src(`${S}/root.ts`)
    expect(root).toContain('setVaultRoots([target])')
    expect(root).toContain('api.extensions.openDir()')
    expect(root).toContain('api.extensions.setDir(joinVaultPath(target, VAULT_INSTALLED_DIR))')
    // Cambiar de vault recarga la ventana: los bundles SEF tienen caché de módulo.
    expect(root).toContain('if (getActiveVault() === target) return')
    expect(root).toContain('window.location.reload()')
    const index = src(`${S}/index.ts`)
    expect(index).toContain('setVaultRoot,')
    const roots = src('src/renderer/src/services/extensions/vaultRoots.ts')
    expect(roots).toContain("window.addEventListener('vault-changed'")
  })

  it('el panel del historial no inventa rutas ni usa un explorador', () => {
    const panel = src(H)
    expect(panel).toContain('listVaults()')
    expect(panel).toContain('baseNameOf(path)')
    expect(panel).toContain('openFolder()')
    expect(panel).not.toContain('@features/explorer')
    expect(panel).not.toContain('runCommand')
  })

  it('el menú de cada vault reusa @ui y responde al ⋯ y al clic derecho', () => {
    const panel = src(H)
    expect(panel).toContain("from '@ui'")
    expect(panel).toContain('ContextMenu')
    expect(panel).toContain('IconButton')
    expect(panel).toContain('type ContextMenuItem')
    expect(panel).toContain('<ProductIcon id="more"')
    expect(panel).toContain('<ProductIcon id="trash"')
    expect(panel).toContain('onContextMenu=')
    expect(panel).toContain('openFromKebab(')
    expect(panel).toContain("t('vault.eliminar')")
    expect(panel).toContain('danger: true')
    expect(panel).toContain('forgetVault(path)')
    expect(panel).toContain('prev?.trigger === trigger ? null')

    // El portal del menú no puede cerrar el popover en capture: mataría el click.
    const host = src('src/renderer/src/features/modals/ModalHost.tsx')
    expect(host).toContain("event.target.closest('[role=\"menu\"]')")

    const history = src(`${S}/history.ts`)
    expect(history).toContain('export function removeVault(path: string): boolean')
    const root = src(`${S}/root.ts`)
    expect(root).toContain('export async function forgetVault(path: string): Promise<void>')
    expect(root).toContain('await setVaultRoots([])')
  })

  it('sin vault no se pinta ningún panel, solo el estado vacío', () => {
    const app = src('src/renderer/src/app/App.tsx')
    expect(app).toContain('<VaultGate>')
    expect(app).toContain('<PanelLayout />')
    expect(app.indexOf('<VaultGate>')).toBeLessThan(app.indexOf('<PanelLayout />'))

    const gate = src('src/renderer/src/features/vault/VaultGate.tsx')
    expect(gate).toContain('export function useVaultAvailable(): boolean')
    expect(gate).toContain('export function VaultGuard(')
    expect(gate).toContain('if (useVaultAvailable()) return <>{children}</>')
    expect(gate).toContain("t('vault.elegi.para.ver')")
    expect(gate).toContain("t('vault.elegir')")
    expect(gate).toContain('openFolder()')

    const boot = src('src/renderer/src/services/extensions/boot.ts')
    expect(boot).toContain('if (getActiveVault()) await loadInstalledExtensions()')
  })

  it('sin vault se ocultan statusbar y menú, pero queda el selector de vault', () => {
    const app = src('src/renderer/src/app/App.tsx')
    expect(app).toContain('<VaultGuard>')
    expect(app).toContain('<StatusBar onOpenSettings={openSettings} />')
    expect(app.indexOf('<VaultGuard>')).toBeLessThan(app.indexOf('<StatusBar'))

    const titlebar = src('src/renderer/src/features/titlebar/Titlebar.tsx')
    expect(titlebar.indexOf('<VaultGuard>')).toBeLessThan(titlebar.indexOf('<MenuBar'))
    // El widget de vault NO va dentro del guard: es la única forma de elegir.
    expect(titlebar.indexOf('<WidgetContainer />')).toBeGreaterThan(titlebar.indexOf('</VaultGuard>'))
  })

  it('los textos están en ambos catálogos', () => {
    for (const catalog of ['es', 'en']) {
      const keys = {
        ...JSON.parse(src(`src/shared/i18n/catalogs/${catalog}/titlebar.json`)),
        ...JSON.parse(src(`src/shared/i18n/catalogs/${catalog}/vault.json`))
      } as Record<string, string>
      for (const key of [
        'titlebar.vaults', 'titlebar.sin.vault',
        'titlebar.vault.anterior', 'titlebar.sin.vault.anterior',
        'titlebar.vault.siguiente', 'titlebar.agregar.vault',
        'titlebar.sin.vaults.todavia', 'titlebar.historial.de.vaults',
        'vault.elegir', 'vault.elegi.para.ver',
        'vault.eliminar', 'vault.opciones'
      ]) {
        expect(keys[key], `${catalog}:${key}`).toBeTruthy()
      }
    }
  })
})
