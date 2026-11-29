// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Términos y condiciones — contrato compartido main ⇄ preload ⇄ renderer.
 *
 * Leand Shell es software libre bajo Apache-2.0; estos términos cubren el
 * SERVICIO (el sitio y lo que el usuario hace con la app). La web es la
 * fuente de verdad y los enlaces se abren en el navegador del sistema.
 */

/** Versión vigente de los documentos legales (Términos + Privacidad). */
export const LEGAL_VERSION = '1.0.0'

/** Enlaces canónicos (dominio de Leand; se abren externos). */
export const LEGAL_LINKS = {
  terms: 'https://leand.art/terms',
  privacy: 'https://leand.art/privacy',
  license: 'https://leand.art/license'
} as const

/** Datos que se aceptan y se registran. */
export interface LegalConsent {
  /** Versión de los documentos aceptada (ver `LEGAL_VERSION`). */
  version: string
  /** Idioma en el que se mostraron los documentos al aceptar. */
  locale: string
}

/** ¿La versión aceptada sigue vigente? (si no, hay que volver a aceptar). */
export function consentIsCurrent(version: string | null | undefined): boolean {
  return version === LEGAL_VERSION
}
