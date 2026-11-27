// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Catálogos de traducción — ARCHIVO GENERADO por `tools/i18n.mjs`.
 *
 * `es` es la BASE (fuente de verdad, escrita a mano). Los demás idiomas se
 * generan con `--translate` y se revisan por PR. No editar a mano: corré
 * `npm run i18n -- --sync` tras agregar o quitar un área.
 */

import activitybarEs from './es/activitybar.json'
import appEs from './es/app.json'
import appearanceEs from './es/appearance.json'
import commonEs from './es/common.json'
import coreEs from './es/core.json'
import extensionviewsEs from './es/extensionviews.json'
import featuresEs from './es/features.json'
import layoutEs from './es/layout.json'
import mainEs from './es/main.json'
import marketEs from './es/market.json'
import modalsEs from './es/modals.json'
import onboardingEs from './es/onboarding.json'
import paletteEs from './es/palette.json'
import servicesEs from './es/services.json'
import settingsEs from './es/settings.json'
import statusbarEs from './es/statusbar.json'
import titlebarEs from './es/titlebar.json'
import vaultEs from './es/vault.json'
import activitybarEn from './en/activitybar.json'
import appEn from './en/app.json'
import appearanceEn from './en/appearance.json'
import commonEn from './en/common.json'
import coreEn from './en/core.json'
import extensionviewsEn from './en/extensionviews.json'
import featuresEn from './en/features.json'
import layoutEn from './en/layout.json'
import mainEn from './en/main.json'
import marketEn from './en/market.json'
import modalsEn from './en/modals.json'
import onboardingEn from './en/onboarding.json'
import paletteEn from './en/palette.json'
import servicesEn from './en/services.json'
import settingsEn from './en/settings.json'
import statusbarEn from './en/statusbar.json'
import titlebarEn from './en/titlebar.json'
import vaultEn from './en/vault.json'

export const esCatalog = { ...activitybarEs, ...appEs, ...appearanceEs, ...commonEs, ...coreEs, ...extensionviewsEs, ...featuresEs, ...layoutEs, ...mainEs, ...marketEs, ...modalsEs, ...onboardingEs, ...paletteEs, ...servicesEs, ...settingsEs, ...statusbarEs, ...titlebarEs, ...vaultEs }

export const enCatalog = { ...activitybarEn, ...appEn, ...appearanceEn, ...commonEn, ...coreEn, ...extensionviewsEn, ...featuresEn, ...layoutEn, ...mainEn, ...marketEn, ...modalsEn, ...onboardingEn, ...paletteEn, ...servicesEn, ...settingsEn, ...statusbarEn, ...titlebarEn, ...vaultEn }

export const catalogs = { es: esCatalog, en: enCatalog } as const

/** Toda clave declarada en la base. Un typo en `t('...')` no compila. */
type RawKey = keyof typeof esCatalog

/** Las claves de plural (`x.one`/`x.other`) se invocan con la clave base. */
type PluralBase<K extends string> = K extends `${infer Base}.one`
  ? Base
  : K extends `${infer Base}.other`
    ? Base
    : never

export type MessageKey = RawKey | PluralBase<RawKey & string>
