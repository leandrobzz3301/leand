// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Sección Apariencia — selector de la vista de temas o extensiones.
 *
 * Las dos mitades viven en módulos propios (`ThemeBrowser/` y
 * `ExtensionBrowser/`) y comparten la carcasa de `Explorer/`. Acá solo está el
 * registry de vistas: ni filtros, ni tarjetas, ni acceso al storage.
 */

import { useState, type JSX } from 'react'
import { SegmentedTabs } from '@ui'
import { useT } from '@core/i18n'
import { SectionShell } from './SectionShell'
import { ThemeBrowser } from './ThemeBrowser'
import { ExtensionBrowser } from './ExtensionBrowser'

/** Las dos caras de Apariencia. Ids y labels salen de acá, no del JSX. */
const APPEARANCE_VIEWS = [
  { id: 'themes', labelKey: 'settings.nav.temas' },
  { id: 'extensions', labelKey: 'settings.nav.extensions' }
] as const
type AppearanceView = (typeof APPEARANCE_VIEWS)[number]['id']

export function AppearanceSection(): JSX.Element {
  const t = useT()
  const [view, setView] = useState<AppearanceView>(APPEARANCE_VIEWS[0].id)

  return (
    <SectionShell fill>
      <SegmentedTabs
        items={APPEARANCE_VIEWS.map((entry) => ({ id: entry.id, label: t(entry.labelKey) }))}
        activeId={view}
        onChange={(id) => setView(id as AppearanceView)}
        ariaLabel={t('settings.nav.temasYExtensiones')}
      />
      {view === 'extensions' ? <ExtensionBrowser /> : <ThemeBrowser />}
    </SectionShell>
  )
}
