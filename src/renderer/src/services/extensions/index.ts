// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Sistema de extensiones SEF — API pública.
 *
 * - `ExtensionRegistry`: store de contribuciones (paneles, botones de la
 *   activity bar, tabs centrales) que alimenta los sistemas de la app.
 * - `bootExtensions()`: carga las builtin (compiladas en el bundle) y las
 *   extensiones del usuario (`.sef` instaladas en userData).
 *
 * El registro es declarativo: cada extensión declara sus contribuciones en
 * su `manifest.json`; el loader las resuelve y las registra aquí.
 */

export { ExtensionRegistry, subscribeToRemoval } from './registry'
export type { ExtensionRemoval } from './registry'
export { bootExtensions } from './boot'
export { loadBuiltinExtensions, registerBuiltinExtensionById } from './loader/builtin'
export { loadInstalledExtensions, registerInstalledExtension } from './loader/installed'
export {
  ExtensionTypeRegistry,
  ensureTypesRegistered
} from './types'
export {
  prepareContributionStyles,
  registerContributionStyle
} from './styles'
export type { ContributionStyleDeclaration } from './styles'
export type {
  ExtensionTypeHandler,
  ExtensionTypeContext,
  ParseContext
} from './types'
export type {
  ExtensionManifest,
  ExtensionContributions,
  PanelContribution,
  ActivityBarContribution,
  CenterTabContribution,
  RegisteredExtension,
  RegisteredCenterTab,
  ComponentResolver
} from './manifest'
export {
  isExtensionEnabled,
  enableExtension,
  disableExtension,
  getDisabledExtensions,
  hydrateEnabled,
  subscribeToEnabled
} from './enabled'
export type { DisabledExtensionMeta } from './enabled'
export type {
  ThemeContribution,
  ThemeDefinition,
  ThemeBackground,
  ThemeFonts,
  ThemeFontSlot
} from './types/themes/schema'
export type { TokenContribution, TokenType } from './types/tokens/schema'
export {
  TOKEN_STYLE_ID,
  getTokenValues,
  subscribeToTokens
} from './types/tokens/logic'
export type { FileIconContribution } from './types/fileIcons/schema'
export type { ProductIconContribution } from './types/productIcons/schema'
export type { RegisteredThemeEntry } from './types/themes/logic'
export type { FontFallbackMode } from './types/themes/logic'
export {
  DEFAULT_THEME_ID,
  listThemes as listRegisteredThemes,
  activateTheme,
  deactivateTheme,
  getActiveThemeId,
  getTheme as getRegisteredTheme,
  getActiveThemeBackground,
  getFontFallbackMode,
  setFontFallbackMode,
  subscribeToThemes
} from './types/themes/logic'