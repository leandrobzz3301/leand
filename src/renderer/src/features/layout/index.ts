// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

export { LayoutProvider, useLayout, bootLayout } from './state'
export { installDefaultPanel } from './defaultPanel'
export type { LayoutSlots } from './state'
export {
  PanelTitleProvider,
  PanelTitleAutoProvider,
  usePanelTitle,
  usePanelTitleValue,
  usePanelTitleOptional
} from './state'
// Botón de header ARRASTRABLE: la API para agregar acciones a un header.
export { HeaderActionButton } from './components/HeaderActionButton/HeaderActionButton'
export type { HeaderActionButtonProps } from './components/HeaderActionButton/HeaderActionButton'
// Store del orden de esos botones (lo mismo que la activity bar, en fila).
export {
  orderHeaderActions,
  moveHeaderAction,
  resetHeaderActions,
  snapshotHeaderActions,
  restoreHeaderActions,
  subscribeToHeaderActions
} from './state'
export type { HeaderActionLike } from './state'
export { PanelLayout } from './components/PanelLayout/PanelLayout'
export { PanelFrame } from './components/PanelFrame/PanelFrame'
export { PanelHost } from './components/PanelHost/PanelHost'
export { TabContentView } from './components/TabContentView/TabContentView'
export { ResizeHandle } from './components/ResizeHandle/ResizeHandle'
export {
  getPanel,
  getRegisteredPanels,
  preloadPanel,
  preloadAllPanels,
  isPanelLoaded,
  subscribeToPanels,
  installPanelModuleCleanup
} from './registry'
export { LayoutShortcuts } from './LayoutShortcuts'
export type { PanelId, SlotId, PanelEntry } from './types'
export { LayoutCommandsBridge } from './CommandsBridge'
export {
  openPanelTab,
  closePanelTabEverywhere,
  closeTabSmart,
  activateTabSmart,
  setSlotPanel,
  toggleSlotPanel,
  toggleSlotVisibility,
  getLastPanelForSlot,
  tabIconFor,
  tabLabelFor
} from './actions'
export { SLOT_IDS, SLOT_LABEL_KEYS } from './slots'
