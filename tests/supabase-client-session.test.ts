// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache License 2.0.
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Sesión del cliente Supabase por cuenta.
 *
 * El backend de la tienda de extensiones comparte cliente con la cuenta.
 * Regresión del bug que dejaba las escrituras (publicar/valorar) fallando
 * DESPUÉS de un login exitoso: `getClientFor` cachea el cliente por cuenta y
 * el login guardaba tokens nuevos sin tocar ese cache, así que se seguía
 * usando el cliente previo sin sesión (rol `anon`).
 */

import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const CLIENT = 'src/main/supabaseClient.ts'
const ACCOUNT = 'src/main/account/service.ts'

describe('cliente por cuenta — la sesión no puede quedar desfasada', () => {
  it('getClientFor verifica la sesión antes de entregar el cliente', () => {
    const code = src(CLIENT)
    expect(code).toContain('ensureSession(client, accountId)')
    // Y el helper inyecta los tokens GUARDADOS cuando no hay sesión en memoria.
    const helper = code.slice(code.indexOf('async function ensureSession'))
    expect(helper).toContain('client.auth.getSession()')
    expect(helper).toContain('client.auth.setSession(')
    expect(helper).toContain('account.accessToken')
  })

  it('el login invalida el cliente cacheado antes de usarlo', () => {
    const code = src(ACCOUNT)
    const login = code.slice(code.indexOf('export async function verifyCode'))
    const idxUpsert = login.indexOf('upsertAccount(')
    const idxForget = login.indexOf('forgetClient(userId)')
    const idxGet = login.indexOf('getClientFor(userId)')
    expect(idxUpsert).toBeGreaterThan(-1)
    expect(idxForget).toBeGreaterThan(idxUpsert)
    expect(idxGet).toBeGreaterThan(idxForget)
  })

  it('reconstruir un cliente NO cierra la sesión (no usa signOut)', () => {
    const code = src(CLIENT)
    const forget = code.slice(code.indexOf('export function forgetClient'))
    expect(forget.slice(0, 400)).not.toContain('signOut')
  })

  it('el backend de la tienda usa el cliente por cuenta (no un anon global)', () => {
    const market = src('src/main/market/service.ts')
    expect(market).toContain('getClientFor(accountId)')
    expect(market).toContain('createClient(SUPABASE_URL')
  })
})