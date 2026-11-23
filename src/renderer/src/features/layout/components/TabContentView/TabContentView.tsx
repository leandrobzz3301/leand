// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { type JSX } from 'react'
import { tabsStore, type StripId, type TabSpec } from '@features/tabs'
import { PanelHost } from '../PanelHost/PanelHost'
import { PanelTitleAutoProvider } from '../../state'
import { getPanel } from '../../registry'

import { t } from '@core/i18n'

/** Título inicial del contexto de header cuando NO hay PanelFrame (strip). */
function panelTitleFor(spec: TabSpec): string {
  if (spec.kind !== 'panel') return spec.label ?? ''
  return spec.label ?? (spec.panelId ? (getPanel(spec.panelId)?.title ?? spec.panelId) : t('layout.panel'))
}

/**
 * Contenido de una tab de panel: `PanelHost` (lazy + ErrorBoundary) dentro de
 * `PanelTitleAutoProvider` para que el panel pueda publicar título y acciones
 * aunque viva como una tab más de un strip. La key es el id de la tab: cada tab
 * mantiene su propia instancia.
 */
export function TabContentView({ tab, stripId }: { tab: TabSpec; stripId?: StripId }): JSX.Element | null {
  const spec = tabsStore.getTab(tab.id) ?? tab
  if (spec.kind !== 'panel') return null
  const publishKey = stripId ? `${stripId}:${spec.id}` : undefined
  return (
    <PanelTitleAutoProvider key={spec.id} initialTitle={panelTitleFor(spec)} publishKey={publishKey}>
      <PanelHost panelId={spec.panelId ?? null} />
    </PanelTitleAutoProvider>
  )
}
