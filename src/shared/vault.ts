// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Contrato IPC del almacenamiento del vault.
 *
 * El vault es la ÚNICA fuente de verdad del estado de la app: todo lo que
 * antes vivía en localStorage (tema, iconos, layout, idioma, keymap, eventos,
 * timeline, preferencias) se guarda en `<vault>/.leand/state.json`. El main
 * resuelve la ruta desde las roots publicadas por `shell:set-roots`, así que
 * el renderer nunca decide dónde se escribe ni puede escaparse del vault.
 *
 * `localStorage` queda reducido al registro de vaults (historial + activo),
 * que es lo único que debe sobrevivir aun sin vault abierto.
 *
 * Las claves son las mismas que usaba la Web Storage API (strings), de modo
 * que los módulos existentes no cambian su forma de leer/escribir.
 */

/** Carpeta privada del shell dentro de cada vault. */
export const VAULT_DIR = '.leand'
/** Archivo, dentro del vault, donde vive el estado del shell. */
export const VAULT_STATE_FILE = `${VAULT_DIR}/state.json`
/**
 * Estructura dentro del vault (todo bajo `.leand`, nada mezclado con los
 * archivos del usuario):
 *
 *   .leand/state.json                       → estado del shell
 *   .leand/extensions/installed/<id>/       → paquetes .sef
 *   .leand/extensions/data/globalStorage/   → globalState + secretos
 *   .leand/extensions/data/workspaceStorage/→ workspaceState + ajustes
 *   .leand/extensions/data/logs/            → logs
 */
export const VAULT_EXTENSIONS_DIR = `${VAULT_DIR}/extensions`
/** Paquetes instalados (lo que lee `listInstalled`). */
export const VAULT_INSTALLED_DIR = `${VAULT_EXTENSIONS_DIR}/installed`
/** Datos y secretos de las extensiones (ExtensionStorage). */
export const VAULT_EXT_DATA_DIR = `${VAULT_EXTENSIONS_DIR}/data`

/** Une segmentos al vault sin depender de `node:path` en el renderer. */
export function joinVaultPath(root: string, ...parts: string[]): string {
  return `${root.replace(/[\\/]+$/, '')}/${parts.filter(Boolean).join('/')}`
}

export const VAULT_IPC = {
  /** Devuelve el mapa completo clave → valor (strings). */
  load: 'vault:load',
  /** Guarda o borra (`value === null`) una clave. */
  save: 'vault:save',
  /** Borra todo el estado del vault activo. */
  clear: 'vault:clear'
} as const

export interface VaultStorageApi {
  load: () => Promise<Record<string, string>>
  save: (key: string, value: string | null) => Promise<void>
  clear: () => Promise<void>
}
