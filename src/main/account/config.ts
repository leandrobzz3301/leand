// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Config del backend de cuentas (Leand ⇄ Supabase).
 *
 * Estas dos constantes son PÚBLICAS por diseño (publishable key): no dan acceso
 * a datos — solo habilitan GoTrue (auth) y lo que las políticas RLS permitan.
 * La `service_role` NUNCA vive en el IDE (sería una vulnerabilidad crítica).
 *
 * Se puede overridear por entorno (útil en tests / self-host).
 *
 * MIGRATION NOTE (English) — 2026-11-24:
 * The defaults below were switched to the new Supabase project
 * (navvapyjkjjlefvvdsob). The previous project was ufcwwigmzgmyyfauymim.
 * See docs/dev/changelog.md for the full rationale, the migrations applied to
 * the new database, and the known limitations (empty market data, and the auth
 * API backend must point at the same project for existing sessions to work).
 * Both values stay public by design; a service_role key must never live here.
 */
export const SUPABASE_URL =
  process.env.LEAND_SUPABASE_URL ?? 'https://navvapyjkjjlefvvdsob.supabase.co'

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.LEAND_SUPABASE_KEY ?? 'sb_publishable_4uGQZeLyoHecc6D0-Zmm5g_6BhTUYPu'

/**
 * Base de la API del CLI (Cloudflare Pages). El IDE reutiliza su flujo de
 * login OTP por email (Resend): `/auth/register` manda el código y
 * `/auth/login` lo verifica y devuelve la sesión. Es la MISMA cuenta: no se
 * toca ni se duplica el sistema de login.
 */
export const CLI_API_BASE = process.env.LEAND_API_BASE ?? 'https://api.leand.art/api'

/** Timeout de las llamadas HTTP a la API. */
export const API_TIMEOUT_MS = 20_000

