// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Panel de la Tienda de extensiones.
 *
 * El frame, el header, el título y el redimensionado los pone el sistema de
 * layouts; acá sólo se compone el provider del mercado con su vista. Es el
 * único sitio que lo hace: el registro de paneles, el botón de la ActivityBar
 * y los comandos trabajan con el id, nunca con el componente.
 */

import type { JSX } from 'react'
import { MarketPanel, MarketProvider } from '@features/market'
import styles from './ExtensionsPanel.module.css'

export function ExtensionsPanel(): JSX.Element {
  return (
    <MarketProvider>
      <div className={styles.panel}>
        <MarketPanel />
      </div>
    </MarketProvider>
  )
}
