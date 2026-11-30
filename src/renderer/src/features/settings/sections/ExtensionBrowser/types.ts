// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Tipos del explorador de extensiones (compartido por sus piezas). */

export type Sort = 'name' | 'version'

export type Status = { kind: 'ok' | 'error'; text: string } | null

export interface Item {
  id: string
  name: string
  version: string
  author?: string
  isBuiltin: boolean
  hidden?: boolean
  orphan?: boolean
  namespace?: string
}

export interface FilterEntry {
  key: string
  label: string
  count: number
}
