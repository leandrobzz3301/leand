// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Panel inicial del layout — sin hardcoding.
 *
 * Un vault nuevo arranca con TODOS los slots cerrados. El único panel abierto
 * es el del primer botón de la barra izquierda, respetando el orden efectivo
 * (incluidos los overrides del usuario y el `when` de cada botón). La elección
 * se toma cuando las extensiones ya registraron sus contribuciones, porque el
 * botón de arriba puede venir de una extensión y no del cascarón.
 *
 * Si el vault YA tiene layout guardado, no se toca nada.
 */

import { getOrderedButtons } from '@features/activitybar/layout'
import { getExtensionContextKey } from '@services/extensions/hostBridge'
import { evaluateWhen } from '@services/extensions/when'
import { extensionsReady } from '@services/extensions/boot'
import { openPanelTab } from './actions'
import { parsePersistedLayout, persistLayoutSnapshot } from './persistence'

export function installDefaultPanel(): void {
  // Se decide ANTES de bootLayout(), que persiste el snapshot vacío del vault
  // nuevo. Si el vault ya tenía layout, el usuario decidirá qué queda abierto.
  const hasSavedLayout = parsePersistedLayout() !== null

  void extensionsReady.then(() => {
    if (hasSavedLayout) return
    const first = getOrderedButtons('left').find((button) =>
      evaluateWhen(button.when, getExtensionContextKey)
    )
    if (!first) return
    openPanelTab(first.target, first.panelId)
    persistLayoutSnapshot()
  })
}
