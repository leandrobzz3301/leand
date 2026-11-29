// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

export { tabsStore } from './store'
export type { TabsEvent } from './store'
export { panelTab, tabPersistsByDefault } from './store'
export { TabStrip, MAX_STRIP_ACTIONS, type StripAction } from './TabStrip'
export {
  TAB_WIDTH_MIN,
  TAB_WIDTH_MAX,
  TAB_WIDTH_DEFAULT,
  clamp as clampTabWidth,
  isTabWidthFixed,
  getTabWidth,
  setTabWidthFixed,
  setTabWidth,
  toggleTabWidthFixed,
  isTabLabelCentered,
  setTabLabelCentered,
  subscribeToTabWidth,
  _resetTabWidthForTests
} from './tabSize'
export {
  isTabsDocked,
  setTabsDocked,
  toggleTabsDocked,
  subscribeToTabsDocked,
  bindTabsDockedContext,
  TABS_DOCKED_CONTEXT_KEY
} from './dock'
export type { TabKind, TabSpec, StripId, StripState } from './types'
export {
  tabHeaderKey,
  setTabHeader,
  getTabHeader,
  getTabTitle,
  subscribeTabHeaders,
  extractHeaderMenuItems,
  _resetTabHeadersForTests,
  type TabHeaderEntry
} from './tabHeaders'
