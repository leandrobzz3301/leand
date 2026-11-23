// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Keymaps deOTHER shells — DATA, sin lógica.
 *
 * El cascarón solo re-mapear COMANDOS DEL SHELL: paleta, ajustes, temas y los
 * toggles de layout. No hay atajos de editor, terminal, explorer ni Git: si una
 * extensión quiere los suyos, los registra ella con `commandRegistry`.
 *
 * Reglas:
 *  - Solo `win`/`linux`: nada de `meta`/`⌘`.
 *  - Los chords se escriben con un espacio (`ctrl+k b`).
 *  - `key: null` deja el comando sin atajo.
 *  - Si el comando no existe (todavía), `applyKeymap` lo reporta en `missing`.
 */

export type KeymapPresetId = 'leand' | 'vscode' | 'jetbrains'

export interface KeymapBinding {
  /** Id de comando del registry del shell. */
  command: string
  /** Combo estilo `mod+shift+p` o `null` para dejarlo sin atajo. */
  key: string | null
  /** Aclaración cuando el original era un chord / no hay equivalente exacto. */
  note?: string
}

export interface KeymapPreset {
  label: string
  /** Cómo se llama el origen del keymap, para la UI. */
  source: string
  bindings: KeymapBinding[]
}

export const KEYMAP_PRESETS: Record<KeymapPresetId, KeymapPreset> = {
  leand: {
    label: 'Leand',
    source: 'Leand Shell',
    bindings: [
      { command: 'app.openSettings', key: 'mod+,' },
      { command: 'palette.open', key: 'mod+shift+p' },
      { command: 'layout.toggleLeft', key: 'mod+b' },
      { command: 'layout.toggleRight', key: 'mod+alt+b' },
      { command: 'layout.toggleBottom', key: 'mod+j' },
      { command: 'theme.cycle', key: 'mod+alt+t' }
    ]
  },
  vscode: {
    label: 'VS Code',
    source: 'Visual Studio Code (Windows/Linux)',
    bindings: [
      { command: 'app.openSettings', key: 'mod+,' },
      { command: 'palette.open', key: 'mod+shift+p' },
      { command: 'layout.toggleLeft', key: 'mod+b' },
      { command: 'layout.toggleBottom', key: 'mod+j' },
      // Chord real de VS Code para el panel lateral derecho.
      { command: 'layout.toggleRight', key: 'ctrl+k b', note: 'Chord de VS Code' },
      { command: 'theme.cycle', key: 'mod+shift+t' }
    ]
  },
  jetbrains: {
    label: 'JetBrains',
    source: 'IntelliJ IDEA / WebStorm',
    bindings: [
      { command: 'app.openSettings', key: 'ctrl+alt+s' },
      { command: 'palette.open', key: 'mod+shift+a' },
      { command: 'layout.toggleLeft', key: 'alt+1' },
      { command: 'layout.toggleRight', key: 'alt+3' },
      { command: 'layout.toggleBottom', key: 'alt+6' },
      { command: 'theme.cycle', key: 'ctrl+alt+t' }
    ]
  }
}

export const KEYMAP_PRESET_IDS = Object.keys(KEYMAP_PRESETS) as KeymapPresetId[]
