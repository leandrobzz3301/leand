// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { useEffect, useState } from 'react'
import { t, useLocale } from '@core/i18n'
import { AppShell } from '@layout/AppShell'
import {
  LayoutProvider,
  PanelLayout,
  LayoutShortcuts,
  LayoutCommandsBridge,
  openPanelTab
} from '@features/layout'
import { MARKET_PANEL_ID } from '@features/market/panel'
import { DragGhost, SplitOverlay } from '@features/dnd'
import { StatusBar } from '@features/statusbar'
import {
  SettingsModal,
  isSettingsSectionId,
  openSettingsModal,
  type SettingsSectionId
} from '@features/settings'
import { ActivityBar } from '@features/activitybar'
import { Titlebar } from '@features/titlebar'
import { VaultGate, VaultGuard } from '@features/vault/VaultGate'
import { CommandPalette } from '@features/palette/CommandPalette'
import { OnboardingProvider, OnboardingWizard } from '@features/onboarding'
import { commandRegistry, type Command } from '@services/commands'
import { restorePersistedKeymap } from '@services/keybindings'

/** Comandos globales del cascarón: no dependen de contextos React internos. */
const APP_COMMANDS: Command[] = [
  {
    id: 'app.openSettings',
    get title() { return t('app.abrir.ajustes') },
    category: 'Configuración',
    keybinding: 'mod+,',
    run: () => openSettingsModal()
  },
  {
    id: 'palette.open',
    get title() { return t('app.paleta.de.comandos') },
    category: 'General',
    run: () => {
      window.dispatchEvent(new CustomEvent('open-command-palette'))
    }
  },
  {
    id: 'app.openExtensions',
    get title() { return t('app.extensiones') },
    category: 'Configuración',
    // La tienda es un panel del layout: el comando lo abre, no un modal.
    run: () => openPanelTab('left', MARKET_PANEL_ID)
  }
]

/**
 * Raíz de la app: composición de módulos genéricos.
 * - LayoutProvider: sistema de layouts modular — slots (izquierda / centro /
 *   derecha) donde se montan los paneles aportados por extensiones.
 * - ActivityBar: barras laterales alimentadas por ExtensionRegistry.
 * - StatusBar: toggles de layout, notificaciones y ajustes.
 */
export function App() {
  // Suscripción al idioma: al cambiarlo, App re-renderiza y con él todo el
  // árbol (los `t()` de los hijos se re-evalúan) sin remontar los paneles.
  useLocale()

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId | undefined>()
  const openSettings = (): void => {
    setSettingsSection(undefined)
    setSettingsOpen(true)
  }
  const closeSettings = (): void => setSettingsOpen(false)

  // Registro de comandos globales + listener del modal de ajustes.
  useEffect(() => {
    const unsubs = APP_COMMANDS.map((command) =>
      commandRegistry.register(command, { allowOverwrite: true })
    )
    // Keymap elegido (Leand / VS Code / JetBrains). Va DESPUÉS del registro:
    // re-registra los comandos con el combo del preset persistido.
    restorePersistedKeymap()

    const handler = (event: Event): void => {
      const section = (event as CustomEvent<{ section?: unknown }>).detail?.section
      setSettingsSection(isSettingsSectionId(section) ? section : undefined)
      setSettingsOpen(true)
    }
    window.addEventListener('open-settings', handler)

    return () => {
      unsubs.forEach((unsub) => unsub())
      window.removeEventListener('open-settings', handler)
    }
  }, [])

  return (
    <OnboardingProvider>
      <AppShell>
        <LayoutProvider>
          <LayoutShortcuts />
          <LayoutCommandsBridge />
          <Titlebar onOpenSettings={openSettings} />
          <VaultGate>
            <div className="app-workspace">
              <ActivityBar side="left" />
              <PanelLayout />
              <ActivityBar side="right" />
            </div>
          </VaultGate>
          <VaultGuard>
            <StatusBar onOpenSettings={openSettings} />
          </VaultGuard>
          {/* Ghost del drag & drop de tabs + overlay del split direccional. */}
          <DragGhost />
          <SplitOverlay />
        </LayoutProvider>
        <SettingsModal
          open={settingsOpen}
          onClose={closeSettings}
          initialSection={settingsSection}
        />
        <CommandPalette />
        <OnboardingWizard />
      </AppShell>
    </OnboardingProvider>
  )
}
