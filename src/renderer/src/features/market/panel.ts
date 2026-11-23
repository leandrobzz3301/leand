// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Id del panel del layout que monta la Tienda de extensiones.
 *
 * Vive en su propio módulo, sin imports de UI, para que el registro de paneles,
 * el botón de la ActivityBar y los comandos lo compartan sin arrastrar el
 * componente (y sin ciclos de imports).
 */
export const MARKET_PANEL_ID = 'extensions'
