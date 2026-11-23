// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Servicio de modales — API pública.
 */

export {
  showModal,
  showOptionModal,
  showAnchoredModal,
  anchoredModalId,
  closeModal,
  closeAllModals,
  closeAllModals as closeAll,
  listActiveModals,
  isModalOpen,
  subscribeToModals,
  snapshotModals,
  resolveOptionModal,
  anchoredX
} from './registry'
export type {
  ModalSpecBase,
  CustomModalSpec,
  OptionsModalSpec,
  AnchoredModalSpec,
  AnchoredRect,
  AnchoredAlign,
  OptionItem,
  ModalHandle,
  ModalRenderContext,
  ModalSize
} from './registry'

// Fachada para extensiones: el mismo registry y el mismo ModalHost que usa el
// shell, sin un segundo pintor ni un tema propio.
export {
  createExtensionModalsApi,
  createExtensionDialogsApi,
  confirmExtension
} from './extensionFacade'
export type {
  ExtensionModalSpec,
  ExtensionModalsApi,
  ExtensionDialogsApi,
  ConfirmOptions
} from './extensionFacade'

import { showOptionModal, type OptionItem } from './registry'

/** Atajo: picker de opciones → Promise<id|null>. */
export function pickOption(title: string, items: Array<OptionItem>, emptyMessage?: string): Promise<string | null> {
  return showOptionModal({ title, items, emptyMessage })
}
