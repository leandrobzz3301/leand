// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * La raíz de extensiones es configurable desde Ajustes → Extensiones. El
 * contrato vive en `shared`, el valor en un único módulo del main y la UI usa
 * sólo claves i18n: ningún literal de ruta ni de canal repetido.
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

describe('raíz de extensiones configurable', () => {
  it('tiene una única fuente de verdad en el main', () => {
    const root = src('src/main/extensions/extensionRoot.ts')
    expect(root).toContain('getDefaultExtensionsRoot')
    expect(root).toContain('getExtensionsRoot')
    expect(root).toContain('setExtensionsRoot')
    expect(root).toContain('resetExtensionsRoot')

    for (const file of [
      'src/main/ipc/extensions.ts',
      'src/main/ipc/extension-host.ts',
      'src/main/market/service.ts',
      'src/main/extensions/permissions.ts',
      'src/main/extensions/tokenize.ts'
    ]) {
      expect(src(file)).toContain('getExtensionsRoot')
      expect(src(file)).not.toContain("path.join(app.getPath('userData'), 'extensions')")
    }
  })

  it('expone el contrato IPC y el puente del preload', () => {
    const contract = src('src/shared/extensions.ts')
    for (const channel of ['setDir', 'resetDir', 'openDir']) {
      expect(contract).toContain(`${channel}: 'extensions:`)
    }
    const preload = src('src/preload/index.ts')
    for (const method of ['setDir:', 'resetDir:', 'openDir:']) {
      expect(preload).toContain(method)
    }
    const handlers = src('src/main/ipc/extensions.ts')
    expect(handlers).toContain('EXTENSIONS_IPC.setDir')
    expect(handlers).toContain('EXTENSIONS_IPC.resetDir')
    expect(handlers).toContain('EXTENSIONS_IPC.openDir')
    expect(handlers).toContain('dialog.showOpenDialog')
    expect(handlers).toContain("properties: ['openDirectory']")
  })

  it('la UI va arriba de la lista, sin hardcodear texto ni ruta', () => {
    const section = src(
      'src/renderer/src/features/settings/sections/ExtensionsSection/ExtensionsSection.tsx'
    )
    expect(section.indexOf('styles.dirBox')).toBeLessThan(section.indexOf('styles.list'))
    expect(section).toContain("api.extensions.extensionsDir()")
    expect(section).toContain('api.extensions.setDir(')
    expect(section).toContain('api.extensions.resetDir()')
    expect(section).toContain('api.extensions.openDir()')
    // El bridge se captura al arrancar: se chequea la capacidad antes de usar
    // los métodos nuevos, para no lanzar TypeError con un preload anterior.
    expect(section).toContain('dirBridgeReady')
    // La lista del registro del renderer se recarga al cambiar de raíz.
    expect(section).toContain('reloadInstalledRuntime')
    expect(section).toContain('loadInstalledExtensions')
    expect(section).toContain('settings.extensiones.carpeta.sin.bridge')
    for (const key of [
      'settings.extensiones.carpeta',
      'settings.extensiones.carpeta.abrir',
      'settings.extensiones.carpeta.aplicar',
      'settings.extensiones.carpeta.restablecer',
      'settings.extensiones.carpeta.aria'
    ]) {
      expect(section).toContain(`t('${key}')`)
    }
  })

  it('las claves nuevas están en ambos catálogos', () => {
    for (const catalog of ['es', 'en']) {
      const keys = JSON.parse(
        src(`src/shared/i18n/catalogs/${catalog}/settings.json`)
      ) as Record<string, string>
      for (const key of [
        'settings.extensiones.carpeta',
        'settings.extensiones.carpeta.abrir',
        'settings.extensiones.carpeta.aplicar',
        'settings.extensiones.carpeta.aria',
        'settings.extensiones.carpeta.invalida',
        'settings.extensiones.carpeta.restablecer',
        'settings.extensiones.carpeta.sin.bridge'
      ]) {
        expect(keys[key], `${catalog}:${key}`).toBeTruthy()
      }
    }
  })
})
