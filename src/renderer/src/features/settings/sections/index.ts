// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Registry de secciones de Ajustes del cascarón.
 *
 * ÚNICA fuente de verdad de la UI de Ajustes: el id de cada sección se deriva
 * de acá (no hay literales repetidos en comandos, eventos ni tests), el label
 * sale del catálogo i18n y el modal sólo consume este registry.
 *
 * La tienda de extensiones es un PANEL del layout (ver
 * `features/layout/registry.tsx`), no una sección: acá queda únicamente el
 * gestor local (.sef/.vsix, activar/desactivar, temas), como siempre.
 */

import type { ComponentType } from 'react'
import { t, type MessageKey } from '@core/i18n'
import { AppearanceSection } from './AppearanceSection'
import { ExtensionsSection } from './ExtensionsSection'
import { ShortcutsSection } from './ShortcutsSection/ShortcutsSection'
import { SystemSection } from './SystemSection'

export interface SettingsSectionDef<Id extends string = string, Parent extends string = string> {
  id: Id
  label: string
  /** Id del ProductIcon del nav. */
  icon: string
  /** Id del padre si la sección es hija desplegable. */
  parent?: Parent
  /** Oculta del nav sin borrar la sección. */
  hidden?: boolean
  component: ComponentType
}

/** Definición corta de una sección: id + clave de label + icono + componente. */
function section<Id extends string, Parent extends string = Id>(
  id: Id,
  labelKey: MessageKey,
  icon: string,
  component: ComponentType,
  parent?: Parent
): SettingsSectionDef<Id, Parent> {
  return {
    id,
    icon,
    parent,
    component,
    // Getter: el label sigue al idioma activo sin tocar los consumidores.
    get label() {
      return t(labelKey)
    }
  }
}

const APPEARANCE_SECTION = section('appearance', 'settings.nav.appearance', 'grid', AppearanceSection)
const SHORTCUTS_SECTION = section('shortcuts', 'settings.nav.shortcuts', 'keyboard', ShortcutsSection)

/** Gestor local de extensiones: instalar, activar/desactivar y temas. */
const EXTENSIONS_SECTION = section(
  'extensions',
  'settings.nav.extensions',
  'extensions',
  ExtensionsSection
)

/** Preferencias del cascarón: idioma y bandeja al cerrar. */
const SYSTEM_SECTION = section('system', 'settings.nav.system', 'settings', SystemSection)

export const SETTINGS_SECTIONS = [
  APPEARANCE_SECTION,
  SHORTCUTS_SECTION,
  EXTENSIONS_SECTION,
  SYSTEM_SECTION
] as const

/** Ids derivados del registry: cambiar una sección no obliga a tocar nada más. */
export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id']
export const DEFAULT_SETTINGS_SECTION_ID: SettingsSectionId = SETTINGS_SECTIONS[0].id

/** Valida el `detail.section` del evento global contra el registry. */
export function isSettingsSectionId(value: unknown): value is SettingsSectionId {
  return typeof value === 'string' && SETTINGS_SECTIONS.some((entry) => entry.id === value)
}
