---
title: "0.1.0"
group: changelog
order: 10
summary: "Primer minor: ajustes completos, preferencias en el vault y actualizaciones desde GitHub."
---
## 0.1.0

Primera versión minor del fork. El cascarón sigue vacío de producto, pero la
experiencia del shell queda completa.

### Cambios

- **Ajustes ordenados**: Sistema, Temas y Extensiones, Atajos, Experimental,
  Acerca de y Legal.
- **Acerca de**: versión y build, comprobación de actualizaciones con
  `electron-updater` desde GitHub Releases, progreso de descarga, reinicio para
  instalar y desinstalación nativa. El crédito vuelve a Scrakk Team.
- **Legal**: términos, privacidad y licencia, con los enlaces apuntando a
  `leand.art`.
- **Experimental**: modo compacto, bordes extra, desactivar una activity bar,
  ancho fijo de tabs y centrado de la etiqueta. El selector de slots es una
  miniatura del layout alimentada por `SLOT_IDS` y el catálogo i18n.
- **Preferencias en el vault**: esas opciones se leen y escriben bajo demanda
  con el mismo storage que idioma, atajos y bandeja; ya no dependen del orden
  de hidratación.
- **Activity Bar**: los botones respetan el slot declarado por cada extensión
  (`target`), así un panel puede abrir en el centro, los laterales o el inferior
  según lo que la extensión pida.
- **Limpieza**: docs sin links rotos ni referencias al IDE removido, y sin el
  flag de migración heredado.

### Verificación

`typecheck`, 83 archivos / 773 tests, `i18n --check --strict`, `docs:check`
y `build` en verde.
