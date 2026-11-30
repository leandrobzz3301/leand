// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Temas de iconos que aportan las extensiones. Antes vivían en un bloque
 * inferior; ahora alimentan el menú del explorador. Mismo patrón de suscripción
 * que el resto de stores del shell.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  getActiveFileIconThemeId,
  listFileIconThemes,
  setActiveFileIconTheme,
  subscribeToFileIcons
} from '@services/fileIcons'
import {
  getActiveProductIconThemeId,
  listProductIconThemes,
  setActiveProductIconTheme,
  subscribeToProductIcons
} from '@services/productIcons'

export function useIconThemes() {
  const [fileThemes, setFileThemes] = useState(listFileIconThemes)
  const [activeFileTheme, setActiveFile] = useState(getActiveFileIconThemeId)
  const [productThemes, setProductThemes] = useState(listProductIconThemes)
  const [activeProductTheme, setActiveProduct] = useState(getActiveProductIconThemeId)

  const refreshFiles = useCallback((): void => {
    setFileThemes(listFileIconThemes())
    setActiveFile(getActiveFileIconThemeId())
  }, [])
  const refreshProducts = useCallback((): void => {
    setProductThemes(listProductIconThemes())
    setActiveProduct(getActiveProductIconThemeId())
  }, [])

  useEffect(() => {
    refreshFiles()
    refreshProducts()
    const offFiles = subscribeToFileIcons(refreshFiles)
    const offProducts = subscribeToProductIcons(refreshProducts)
    return () => {
      offFiles()
      offProducts()
    }
  }, [refreshFiles, refreshProducts])

  return {
    fileThemes,
    activeFileTheme,
    productThemes,
    activeProductTheme,
    selectFile: setActiveFileIconTheme,
    selectProduct: setActiveProductIconTheme
  }
}
