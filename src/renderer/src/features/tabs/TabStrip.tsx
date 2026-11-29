// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { ProductIcon } from '@services/productIcons/components'
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type JSX,
  type MouseEvent as ReactMouseEvent,
  type ReactNode
} from 'react'
import { useDndState, useDropZone } from '@features/dnd'
import { ContextMenu, type ContextMenuItem } from '@ui'
import { tabsStore } from './store'
import {
  getTabWidth,
  isTabLabelCentered,
  isTabWidthFixed,
  subscribeToTabWidth
} from './tabSize'
import {
  extractHeaderMenuItems,
  getTabHeader,
  getTabTitle,
  subscribeTabHeaders,
  tabHeaderKey
} from './tabHeaders'
import type { StripId, TabSpec } from './types'
import styles from './TabStrip.module.css'

import { t } from '@core/i18n'
interface TabStripProps {
  /** Strip que renderiza (sus tabs + activa vienen del tabsStore). */
  stripId: StripId
  /** Ícono decorativo por tab (resuelto por el host del strip). */
  iconFor?: (tab: TabSpec) => ComponentType<{ size?: number }> | undefined
  /** Al activar una tab (default: tabsStore.activateTab). */
  onActivate?: (tab: TabSpec, stripId: StripId) => void
  /** Al cerrar una tab (default: tabsStore.closeTab). */
  onClose?: (tab: TabSpec, stripId: StripId) => void
  /** Acción del botón "+" al final del strip. Sin esto no se muestra. */
  onAddTab?: () => void
  /** Etiqueta accesible del "+". */
  addTabLabel?: string
  /** Acciones custom del contenedor derecho del strip (máx 4). */
  actions?: StripAction[]
}

/** Botón custom del contenedor derecho de un TabStrip. */
export interface StripAction {
  id: string
  label: string
  title?: string
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
}

/** Tope de acciones por strip (el contenedor derecho no crece sin fin). */
export const MAX_STRIP_ACTIONS = 4

interface TabItemProps {
  tab: TabSpec
  stripId: StripId
  index: number
  active: boolean
  icon?: ComponentType<{ size?: number }>
  /** Cadena ⇄ de las demás tabs cuando el contenido está dividido. */
  chain?: Array<{ icon?: ComponentType<{ size?: number }>; label: string }>
  dragging: boolean
  onSelect: () => void
  onClose: () => void
}

/**
 * Una tab del strip. Registra su propia zona de drop (before/after según la
 * mitad de su ancho). El drag arranca en el pointerdown y lo resuelve la
 * sesión global de dnd; un click simple selecciona la tab.
 */
function TabItem({
  tab,
  stripId,
  index,
  active,
  icon,
  chain,
  dragging,
  onSelect,
  onClose
}: TabItemProps): JSX.Element {
  const zone = useDropZone({ kind: 'tab', stripId, tabIndex: index })
  const Icon = icon
  const closeRef = useRef<HTMLSpanElement | null>(null)

  // El glifo de la X se rasteriza asimétrico en posiciones fraccionarias de
  // device pixel: lo encajamos al pixel más cercano para que todas las tabs
  // lo vean idéntico.
  useLayoutEffect(() => {
    const snap = (): void => {
      const svg = closeRef.current?.querySelector('svg')
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return
      const dpr = window.devicePixelRatio || 1
      const x = Math.round(rect.left * dpr) / dpr - rect.left
      const y = Math.round(rect.top * dpr) / dpr - rect.top
      svg.style.transform = `translate(${x}px, ${y}px)`
    }
    snap()
    window.addEventListener('scroll', snap, true)
    window.addEventListener('resize', snap)
    return () => {
      window.removeEventListener('scroll', snap, true)
      window.removeEventListener('resize', snap)
    }
  }, [index])

  // Con ancho fijo, cada tab lee la custom property del contenedor (ver .tabs).
  const tabFixedWidth = isTabWidthFixed() ? getTabWidth() : 0
  const tabCenter = tabFixedWidth > 0 && isTabLabelCentered()

  const classes = [
    styles.tab,
    active ? styles.tabActive : null,
    dragging ? styles.tabDragging : null,
    tabFixedWidth ? styles.tabFixed : null,
    tabCenter ? styles.tabFixedCenter : null
  ]
    .filter(Boolean)
    .join(' ')

  // Drag DECLARATIVO: el detector global de [data-drag-header] convierte la
  // tab en manija con solo estos atributos. La X lleva [data-drag-ignore].
  const dragAttrs = tab.fixed
    ? null
    : {
        'data-drag-header': '',
        'data-drag-strip': stripId,
        'data-drag-tab': tab.id,
        'data-drag-label': tab.label
      }

  return (
    <button
      ref={zone.ref}
      type="button"
      role="tab"
      aria-selected={active}
      className={classes}
      style={
        dragging
          ? { position: 'relative', zIndex: 10, cursor: 'grabbing', opacity: 0.45 }
          : undefined
      }
      onClick={() => onSelect()}
      {...dragAttrs}
    >
      {Icon ? <Icon size={14} aria-hidden="true" /> : null}
      <span className={styles.label}>{tab.label}</span>
      {chain
        ? chain.map((item, i) => (
            <Fragment key={i}>
              <span className={styles.chainSep} aria-hidden="true">
                ⇄
              </span>
              {item.icon ? <item.icon size={14} aria-hidden="true" /> : null}
              <span className={styles.chainItem}>{item.label}</span>
            </Fragment>
          ))
        : null}
      {tab.closable !== false && !tab.fixed ? (
        <span
          ref={closeRef}
          role="button"
          aria-label={`Cerrar ${tab.label ?? ''}`}
          className={styles.close}
          data-drag-ignore=""
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation()
            onClose()
          }}
        >
          <span className={styles.dirtyDot} aria-hidden="true" />
          <ProductIcon id="x" size={11} aria-hidden="true" />
        </span>
      ) : null}
    </button>
  )
}

/** Etiqueta visible de una tab: título publicado → label → panel → id. */
function defaultLabel(tab: TabSpec, stripId: StripId): string {
  const published = getTabTitle(tabHeaderKey(stripId, tab.id))
  if (published) return published
  if (tab.label) return tab.label
  if (tab.kind === 'panel' && tab.panelId) return tab.panelId
  return t('features.panel')
}

/**
 * Barra de tabs de un strip: lee el tabsStore, pinta las tabs con drag &
 * drop genérico (reorden / mover entre strips) y ofrece el menú ⋯ con las
 * acciones que el panel activo publicó en su header.
 */
export function TabStrip({ stripId, iconFor, onActivate, onClose, onAddTab, addTabLabel, actions }: TabStripProps): JSX.Element | null {
  const [version, setVersion] = useState(0)
  const drag = useDndState()
  const [menu, setMenu] = useState<{
    x: number
    y: number
    items: ContextMenuItem[]
    trigger: Element
  } | null>(null)

  useEffect(() => tabsStore.subscribe(() => setVersion((value) => value + 1)), [])
  useEffect(() => subscribeTabHeaders(() => setVersion((value) => value + 1)), [])
  // Ancho fijo opcional: repintar al activarlo/cambiar el valor desde Ajustes.
  useEffect(() => subscribeToTabWidth(() => setVersion((value) => value + 1)), [])
  void version

  // Se calcula en cada render (barato) para que el cambio se refleje al instante.
  const fixedWidth = isTabWidthFixed() ? getTabWidth() : 0

  const strip = tabsStore.getStrip(stripId)
  const tabs = strip?.tabs ?? []
  const splitActive = !!strip?.splitDir && tabs.length >= 2

  const draggingTabId =
    drag.phase === 'dragging' && drag.payload?.type === 'tab' ? drag.payload.tabId : null

  const stripZone = useDropZone({ kind: 'strip', stripId })

  // Ref combinado ESTABLE: si cambia en cada render, React hace detach/attach
  // y cada uno llama setState → loop de updates con muchos strips.
  const tabsRef = useRef<HTMLDivElement | null>(null)
  const stripRef = stripZone.ref
  const setTabsNode = useCallback(
    (element: HTMLDivElement | null) => {
      tabsRef.current = element
      stripRef(element)
    },
    [stripRef]
  )

  // Scroll horizontal con la RUEDA sobre el strip cuando las tabs desbordan.
  useEffect(() => {
    const element = tabsRef.current
    if (!element) return undefined
    const onWheel = (event: WheelEvent): void => {
      if (element.scrollWidth <= element.clientWidth) return
      const delta =
        Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      if (delta === 0) return
      event.preventDefault()
      element.scrollLeft += delta
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [tabs.length])

  const handleSelect = useCallback(
    (tab: TabSpec): void => {
      if (drag.phase === 'dragging' && drag.payload?.tabId === tab.id) return
      if (onActivate) onActivate(tab, stripId)
      else tabsStore.activateTab(stripId, tab.id)
    },
    [drag.phase, drag.payload?.tabId, onActivate, stripId]
  )

  const handleClose = useCallback(
    (tab: TabSpec): void => {
      if (onClose) onClose(tab, stripId)
      else tabsStore.closeTab(stripId, tab.id)
    },
    [onClose, stripId]
  )

  const dragTarget = drag.phase === 'dragging' ? drag.target : null
  const target = dragTarget?.stripId === stripId ? dragTarget : null
  const showGap = !!target && !target.split

  if (tabs.length === 0) return null

  const rendered: JSX.Element[] = []
  tabs.forEach((tab, index) => {
    if (showGap && target!.index === index) {
      rendered.push(<span key={`gap-${index}`} className={styles.gap} aria-hidden="true" />)
    }
    const icon = tab.icon ?? iconFor?.(tab)
    const chain =
      index === 0 && splitActive
        ? tabs.slice(1).map((item) => ({
            icon: item.icon ?? iconFor?.(item),
            label: defaultLabel(item, stripId)
          }))
        : undefined
    rendered.push(
      <TabItem
        key={tab.id}
        tab={{ ...tab, label: defaultLabel(tab, stripId) }}
        stripId={stripId}
        index={index}
        active={strip?.activeId === tab.id}
        icon={icon}
        chain={chain}
        dragging={draggingTabId === tab.id}
        onSelect={() => handleSelect(tab)}
        onClose={() => handleClose(tab)}
      />
    )
  })
  if (showGap && target!.index >= tabs.length) {
    rendered.push(<span key="gap-end" className={styles.gap} aria-hidden="true" />)
  }

  const activeTab = strip?.activeId ? tabs.find((tab) => tab.id === strip.activeId) ?? null : null
  const overflowItems =
    activeTab && !splitActive
      ? extractHeaderMenuItems(getTabHeader(tabHeaderKey(stripId, activeTab.id)))
      : []

  const openOverflowMenu = (event: ReactMouseEvent<HTMLButtonElement>): void => {
    const trigger = event.currentTarget
    const entry = activeTab ? getTabHeader(tabHeaderKey(stripId, activeTab.id)) : null
    const items = extractHeaderMenuItems(entry)
    if (items.length === 0) return
    const rect = trigger.getBoundingClientRect()
    const x = event.clientX || rect.left
    const y = event.clientY || rect.bottom
    // Segundo clic en el mismo botón alterna (cierra) en vez de reabrir.
    setMenu((prev) => (prev?.trigger === trigger ? null : { x, y, items, trigger }))
  }

  return (
    <div className={styles.strip}>
      <div
        ref={setTabsNode}
        className={[styles.tabs, fixedWidth ? styles.tabsFixed : null].filter(Boolean).join(' ')}
        style={fixedWidth ? ({ '--tab-fixed-w': `${fixedWidth}px` } as CSSProperties) : undefined}
        role="tablist"
        aria-label={t('features.tabs.abiertas')}
      >
        {rendered}
        {onAddTab ? (
          <button
            type="button"
            className={styles.addTab}
            aria-label={addTabLabel ?? t('features.nueva.tab')}
            title={addTabLabel ?? t('features.nueva.tab')}
            onClick={onAddTab}
          >
            <ProductIcon id="plus" size={15} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {overflowItems.length > 0 ? (
        <button
          type="button"
          className={styles.overflow}
          aria-label={`Opciones de ${activeTab?.label ?? t('features.la.tab.activa')}`}
          title={t('features.opciones.de.la.tab.activa')}
          onClick={openOverflowMenu}
        >
          <ProductIcon id="more" size={15} aria-hidden="true" />
        </button>
      ) : null}
      {actions && actions.length > 0 ? (
        <div className={styles.stripActions} role="toolbar" aria-label={t('features.acciones.del.strip')}>
          {actions.slice(0, MAX_STRIP_ACTIONS).map((action) => (
            <button
              key={action.id}
              type="button"
              className={styles.stripAction}
              aria-label={action.label}
              title={action.title ?? action.label}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.icon}
            </button>
          ))}
        </div>
      ) : null}
      {menu ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menu.items}
          trigger={menu.trigger}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </div>
  )
}
