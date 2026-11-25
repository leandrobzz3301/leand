// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Sección Sistema — preferencias del cascarón.
 *
 * Misma forma que Apariencia/Atajos/Extensiones: un componente registrado en
 * `sections/index.ts`, sin conocer el modal ni el registry. Dos temas:
 *
 *  - Idioma de la interfaz (movido acá desde Apariencia). Lo persiste
 *    `@core/i18n` y se aplica al instante.
 *  - Ocultar la app en la bandeja al cerrar. Lo persiste `@services/storage` y
 *    se sincroniza al main por IPC (es quien decide si intercepta el `close`).
 */

import { useState, type JSX } from 'react'
import { SegmentedTabs, ToggleSwitch } from '@ui'
import {
  getLocalePreference,
  setLocalePreference,
  useT,
  type LocalePreference
} from '@core/i18n'
import { api } from '@services/api'
import { getPersistedHideOnClose, persistHideOnClose } from '@services/storage'
import styles from './SystemSection.module.css'

export function SystemSection(): JSX.Element {
  const t = useT()
  const [localePref, setLocalePref] = useState<LocalePreference>(() => getLocalePreference())
  const [hideOnClose, setHideOnClose] = useState(() => getPersistedHideOnClose())

  const pickLocale = (preference: LocalePreference): void => {
    setLocalePreference(preference)
    setLocalePref(preference)
  }

  const toggleHideOnClose = (next: boolean): void => {
    persistHideOnClose(next)
    setHideOnClose(next)
    void api.settings.setHideOnClose(next)
  }

  return (
    <div className={styles.section}>
      <div className={styles.headerText}>
        <h3>{t('settings.nav.system')}</h3>
        <p>{t('settings.system.hint')}</p>
      </div>

      <div className={styles.box}>
        <div className={styles.boxHead}>
          <span className={styles.boxName}>{t('appearance.language.label')}</span>
        </div>
        <SegmentedTabs
          ariaLabel={t('appearance.language.aria')}
          activeId={localePref}
          onChange={(id) => pickLocale(id as LocalePreference)}
          items={[
            { id: 'system', label: t('common.system') },
            { id: 'es', label: t('settings.espanol') },
            { id: 'en', label: t('settings.english') }
          ]}
        />
        <p className={styles.hint}>{t('appearance.language.hint')}</p>
      </div>

      <div className={styles.box}>
        <div className={styles.boxHead}>
          <span className={styles.boxName}>{t('settings.system.tray.label')}</span>
          <ToggleSwitch
            checked={hideOnClose}
            onChange={toggleHideOnClose}
            label={t('settings.system.tray.label')}
          />
        </div>
        <p className={styles.hint}>{t('settings.system.tray.hint')}</p>
      </div>
    </div>
  )
}
