// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tipo 'tokens' — handler declarativo puro. Un token es DATA del manifest,
 * igual que un tema o un botón: no ejecuta código del paquete.
 */

import type { AnyExtensionTypeHandler, ExtensionTypeContext } from '../handler'
import { parseTokenContributions, type TokenContribution } from './schema'
import { registerTokens, unregisterTokens, type RegisteredTokenRef } from './logic'

export const tokensHandler: AnyExtensionTypeHandler = {
  kind: 'tokens',

  parse(raw): TokenContribution[] | null {
    return parseTokenContributions(raw)
  },

  register(contribution: TokenContribution, ctx: ExtensionTypeContext): RegisteredTokenRef[] {
    return registerTokens(ctx.extensionId, [contribution])
  },

  unregister(owned) {
    unregisterTokens(owned)
  }
}
