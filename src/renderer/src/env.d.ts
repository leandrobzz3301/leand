// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Constantes inyectadas por electron-vite (build/electron-vite.*.ts).
 * Deben declararse como globales (el archivo es un módulo por el `export {}`).
 */
declare global {
  /** Versión del IDE (package.json). */
  const __APP_VERSION__: string
  /** Marca de build / watermark (env LEAND_BUILD_ID en prod). */
  const __BUILD_ID__: string
}

export {}
