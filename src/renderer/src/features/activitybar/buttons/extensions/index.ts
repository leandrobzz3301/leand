// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Botón de la Tienda de extensiones — barra izquierda, slot izquierdo.
 *
 * El id del panel, el label y el ícono salen de sus fuentes únicas (constante
 * del market, catálogo i18n y registro de product icons); acá no se repite
 * ningún componente ni se importa la tienda.
 */

import type { ActivityBarButton } from '../../types'
import { MARKET_PANEL_ID } from '@features/market/panel'
import { productIcon } from '@services/productIcons/components'

import { t } from '@core/i18n'

const extensions: ActivityBarButton = {
  id: MARKET_PANEL_ID,
  get label() {
    return t('layout.panel.extensions')
  },
  icon: productIcon('extensions'),
  side: 'left',
  target: 'left',
  panelId: MARKET_PANEL_ID,
  order: 60
}

export default extensions
