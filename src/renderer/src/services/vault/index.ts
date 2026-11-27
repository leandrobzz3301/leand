// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/** Vaults — API pública del historial de carpetas y la raíz activa. */

export {
  baseNameOf,
  listVaults,
  getActiveVault,
  subscribeToVaults,
  recordVault,
  prevVault,
  nextVault,
  removeVault,
  _resetVaultsForTests,
  type VaultListener
} from './history'

export {
  setVaultRoot,
  openFolder,
  forgetVault,
  isVaultSwitching,
  subscribeToVaultSwitch
} from './root'

export {
  webStorage,
  hydrateVaultStorage,
  flushVaultStorage,
  installVaultWebStorage,
  migrateLegacyStorage,
  subscribeToVaultStorage
} from './storage'
