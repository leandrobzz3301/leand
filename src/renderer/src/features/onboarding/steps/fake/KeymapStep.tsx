// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Paso 4 — Atajos. FAKE: solo UI (los presets reales viven en
 * `services/keybindings` y se aplican desde Ajustes).
 *
 * Los perfiles y combinaciones son de mentira a propósito: sirven para ver la
 * pantalla con contenido verosímil. Solo muestra atajos DEL SHELL (paleta,
 * paneles, tema): las extensiones registran los suyos.
 */

import { useEffect, type JSX } from 'react'
import type { StepContext } from '../../types'
import {
  CardGrid,
  OptionCard,
  PreviewNote,
  SectionLabel,
  ShortcutList,
  ShortcutRow,
  Stack
} from '../kit'

import { t } from '@core/i18n'
/** Perfil que arranca marcado. */
const DEFAULT_PROFILE_ID = 'leand'

interface DemoShortcut {
  action: string
  keys: string[]
}

interface DemoProfile {
  id: string
  title: string
  description: string
  badge?: string
  shortcuts: DemoShortcut[]
}

/** Perfiles DEMO (maqueta). */
const DEMO_PROFILES: DemoProfile[] = [
  {
    id: 'leand',
    get title() { return t('onboarding.leand') },
    get description() { return t('onboarding.los.atajos.del.editor.tal') },
    badge: 'Actual',
    shortcuts: [
      { get action() { return t('onboarding.paleta.de.comandos') }, keys: [t('onboarding.ctrl'), t('onboarding.shift'), 'P'] },
      { get action() { return t('onboarding.buscar.archivo') }, keys: [t('onboarding.ctrl'), 'B'] },
      { get action() { return t('onboarding.buscar.en.archivo') }, keys: [t('onboarding.ctrl'), 'J'] },
      { action: 'Tema', keys: [t('onboarding.ctrl'), t('onboarding.alt'), 'T'] }
    ]
  },
  {
    id: 'vscode',
    get title() { return t('onboarding.vs.code') },
    get description() { return t('onboarding.los.mismos.atajos.que.ya') },
    shortcuts: [
      { get action() { return t('onboarding.paleta.de.comandos') }, keys: [t('onboarding.ctrl'), t('onboarding.shift'), 'P'] },
      { get action() { return t('onboarding.buscar.archivo') }, keys: [t('onboarding.ctrl'), 'B'] },
      { get action() { return t('onboarding.buscar.en.archivo') }, keys: [t('onboarding.ctrl'), 'J'] },
      { action: 'Tema', keys: [t('onboarding.ctrl'), t('onboarding.shift'), 'T'] }
    ]
  },
  {
    id: 'jetbrains',
    title: 'JetBrains',
    get description() { return t('onboarding.esquema.de.intellij.webstorm') },
    shortcuts: [
      { get action() { return t('onboarding.buscar.accion') }, keys: [t('onboarding.ctrl'), t('onboarding.shift'), 'A'] },
      { get action() { return t('onboarding.buscar.archivo') }, keys: [t('onboarding.alt'), '1'] },
      { get action() { return t('onboarding.buscar.en.archivo') }, keys: [t('onboarding.alt'), '6'] },
      { action: 'Tema', keys: [t('onboarding.ctrl'), t('onboarding.alt'), 'T'] }
    ]
  }
]

export function KeymapStep({ choice, setChoice }: StepContext): JSX.Element {
  const selected =
    DEMO_PROFILES.find((profile) => profile.title === choice) ??
    DEMO_PROFILES.find((profile) => profile.id === DEFAULT_PROFILE_ID) ??
    DEMO_PROFILES[0]

  useEffect(() => {
    if (choice === null) setChoice(selected.title)
  }, [choice, selected.title, setChoice])

  return (
    <Stack gap={4}>
      <Stack gap={3}>
        <SectionLabel>{t('onboarding.perfil.de.atajos')}</SectionLabel>
        <CardGrid>
          {DEMO_PROFILES.map((profile) => (
            <OptionCard
              key={profile.id}
              icon="keyboard"
              title={profile.title}
              description={profile.description}
              badge={profile.badge}
              selected={profile.id === selected.id}
              onSelect={() => setChoice(profile.title)}
            />
          ))}
        </CardGrid>
      </Stack>

      <Stack gap={3}>
        <SectionLabel>{t('onboarding.asi.quedaria')}{selected.title}»</SectionLabel>
        <ShortcutList>
          {selected.shortcuts.map((shortcut) => (
            <ShortcutRow key={shortcut.action} action={shortcut.action} keys={shortcut.keys} />
          ))}
        </ShortcutList>
      </Stack>

      <PreviewNote>{t('onboarding.los.perfiles.de.atajos.son')}</PreviewNote>
    </Stack>
  )
}
