// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Fachada de UI para extensiones sobre el servicio GLOBAL de modales.
 *
 * Una extensión no pinta sus propios overlays: pide un modal y el ModalHost
 * del shell (montado una sola vez) lo dibuja con el tema activo. Esta capa no
 * tiene lógica de producto: sólo adapta `showModal`/`closeModal` a la API que
 * recibe la extensión y arma la confirmación con los botones primitivos de @ui.
 */

import { type JSX } from 'react'
import { LoadingButton } from '@ui'
import { showModal, closeModal, type CustomModalSpec, type ModalHandle } from './registry'
import styles from './ExtensionFacade.module.css'

/** Modal custom: el cuerpo lo aporta la extensión, el cromo lo pone el shell. */
export type ExtensionModalSpec = Omit<CustomModalSpec, 'kind'>

export interface ExtensionModalsApi {
  /** Abre un modal y devuelve su id (para `close`). */
  show(spec: ExtensionModalSpec): ModalHandle
  /** Cierra un modal abierto por esta API. */
  close(id: string): void
}

export interface ConfirmOptions {
  title: string
  message: string
  /** Pinta el botón de aceptar como acción destructiva. */
  danger?: boolean
}

export interface ExtensionDialogsApi {
  /** true = aceptó, false = canceló o cerró el diálogo. */
  confirm(options: ConfirmOptions): Promise<boolean>
}

function ConfirmBody({
  message,
  danger,
  onCancel,
  onConfirm
}: {
  message: string
  danger: boolean
  onCancel: () => void
  onConfirm: () => void
}): JSX.Element {
  return (
    <>
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        <LoadingButton variant="neutral" onClick={onCancel}>
          Cancelar
        </LoadingButton>
        <LoadingButton variant={danger ? 'danger' : 'accent'} onClick={onConfirm}>
          Aceptar
        </LoadingButton>
      </div>
    </>
  )
}

/**
 * Confirmación modal. Usa `showModal` (no un overlay propio) para que haya un
 * solo pintor y un solo tema. Resuelve `false` si el usuario cierra con Esc o
 * haciendo click afuera.
 */
export function confirmExtension(options: ConfirmOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (value: boolean): void => {
      if (settled) return
      settled = true
      resolve(value)
    }

    showModal({
      title: options.title,
      size: 'sm',
      onClose: () => finish(false),
      render: ({ close }) => (
        <ConfirmBody
          message={options.message}
          danger={options.danger === true}
          onCancel={() => {
            finish(false)
            close()
          }}
          onConfirm={() => {
            finish(true)
            close()
          }}
        />
      )
    })
  })
}

export function createExtensionModalsApi(): ExtensionModalsApi {
  return {
    show: (spec) => showModal(spec),
    close: (id) => closeModal(id)
  }
}

export function createExtensionDialogsApi(): ExtensionDialogsApi {
  return {
    confirm: (options) => confirmExtension(options)
  }
}
