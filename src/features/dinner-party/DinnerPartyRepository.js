import { STORAGE_KEY } from './data'
import { DinnerPartySession } from './DinnerPartySession'
import { isSupabaseConfigured, supabaseClient } from '../../lib/supabase'

const SHARED_SESSION_ID = 'main'

export class SessionConflictError extends Error {
  constructor() {
    super('Sesi berubah di perangkat lain. Perubahan ini tidak disimpan.')
    this.name = 'SessionConflictError'
  }
}

export function getSharedSessionLoadErrorMessage(error) {
  const message = error?.message || 'Unknown Supabase error.'
  const isMissingTable =
    error?.code === 'PGRST205' ||
    /could not find the table .*christmas_dinner_sessions.*schema cache/i.test(message)
  const isMissingRecoveryFunction =
    error?.code === 'PGRST202' ||
    /could not find the function .*ensure_christmas_dinner_session.*schema cache/i.test(
      message,
    )
  const isMissingSessionRow =
    error?.code === 'PGRST116' ||
    /cannot coerce the result to a single json object/i.test(message)

  if (isMissingTable) {
    return [
      'Tabel sesi belum ditemukan pada Data API Supabase.',
      'Pastikan URL aplikasi menunjuk ke project yang benar, lalu jalankan seluruh file migration secara berurutan, mulai dari 20261211000000_shared_dinner_session.sql.',
      "Jika tabel sudah ada, pastikan schema public diekspos di Integrations > Data API, lalu jalankan: NOTIFY pgrst, 'reload schema';",
    ].join('\n\n')
  }

  if (isMissingRecoveryFunction || isMissingSessionRow) {
    return [
      isMissingSessionRow
        ? 'Baris sesi utama belum ditemukan pada Supabase.'
        : 'Fungsi pemulihan sesi belum tersedia pada Supabase.',
      'Jalankan migration 20261211000002_ensure_shared_dinner_session.sql dan 20261211000003_relational_dinner_data.sql secara berurutan di SQL Editor project yang digunakan aplikasi, lalu muat ulang halaman.',
    ].join('\n\n')
  }

  return `Tidak dapat memuat sesi bersama dari Supabase: ${message}`
}

export class DinnerPartyRepository {
  constructor(storage = null, client = supabaseClient) {
    this.storage = storage
    this.client = client
    this.isCloudEnabled = isSupabaseConfigured && Boolean(client)
    this.sharedChannel = null
    this.sharedWatchers = new Set()
    this.sharedChannelCleanupTimer = null
  }

  load(search = window.location.search) {
    let session = new DinnerPartySession()

    try {
      const storage = this.storage ?? window.localStorage
      const saved = storage.getItem(STORAGE_KEY)
      if (saved) session = new DinnerPartySession(JSON.parse(saved))
    } catch (error) {
      console.error('Tidak dapat membaca sesi Christmas Dinner dari localStorage.', error)
    }

    const nameParam = new URLSearchParams(search).get('name')
    if (nameParam) {
      const guest = session.guests.find(
        (name) => name.toLowerCase() === nameParam.trim().toLowerCase(),
      )
      if (guest) session = session.selectGuestFromQuery(guest)
    }

    return session
  }

  save(session) {
    try {
      const storage = this.storage ?? window.localStorage
      storage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch (error) {
      console.error('Tidak dapat menyimpan sesi Christmas Dinner ke localStorage.', error)
    }
  }

  async loadShared() {
    const { data, error } = await this.client.rpc(
      'ensure_christmas_dinner_session',
    )

    if (error) throw error
    const row = Array.isArray(data) ? data[0] : null
    if (!row?.state || !Number.isSafeInteger(row.revision)) {
      throw new Error('Supabase tidak mengembalikan state sesi yang valid.')
    }

    return {
      session: new DinnerPartySession(row.state),
      revision: row.revision,
    }
  }

  async saveShared(session, revision) {
    const { data, error } = await this.client.rpc(
      'save_christmas_dinner_session',
      {
        p_state: session.toJSON(),
        p_expected_revision: revision,
      },
    )

    if (error) {
      if (
        error.code === 'PGRST202' ||
        /could not find the function .*save_christmas_dinner_session.*schema cache/i.test(
          error.message || '',
        )
      ) {
        throw new Error(
          'Schema Supabase belum diperbarui. Jalankan migration 20261211000003_relational_dinner_data.sql.',
        )
      }
      throw error
    }
    if (data === null) throw new SessionConflictError()
    if (!Number.isSafeInteger(data)) {
      throw new Error('Supabase tidak mengembalikan revision sesi yang valid.')
    }

    return data
  }

  async resetShared(revision) {
    const { data, error } = await this.client.rpc(
      'reset_christmas_dinner_session',
      { p_expected_revision: revision },
    )

    if (error) {
      if (
        error.code === 'PGRST202' ||
        /could not find the function .*reset_christmas_dinner_session.*schema cache/i.test(
          error.message || '',
        )
      ) {
        throw new Error(
          'Fungsi reset Supabase belum tersedia. Jalankan migration 20261211000006_atomic_reset_dinner_session.sql.',
        )
      }
      throw error
    }

    const row = Array.isArray(data) ? data[0] : null
    if (!row) throw new SessionConflictError()
    if (!row.state || !Number.isSafeInteger(row.revision)) {
      throw new Error('Supabase tidak mengembalikan state reset yang valid.')
    }

    return {
      session: new DinnerPartySession(row.state),
      revision: row.revision,
    }
  }

  async performGuestAction(action, params, revision) {
    const { data, error } = await this.client.rpc(
      'perform_christmas_dinner_guest_action',
      {
        p_action: action,
        p_guest: params.guest ?? null,
        p_question_id: params.questionId ?? null,
        p_question_text: params.questionText ?? null,
        p_prize_number: params.prizeNumber ?? null,
        p_expected_revision: revision,
      },
    )

    if (error) {
      if (
        error.code === 'PGRST202' ||
        /could not find the function .*perform_christmas_dinner_guest_action.*schema cache/i.test(
          error.message || '',
        )
      ) {
        throw new Error(
          'Aksi sesi Supabase belum tersedia. Jalankan migration 20261211000007_guest_session_actions.sql, 20261211000008_admin_question_draw.sql, dan 20261211000009_guest_question_draw.sql secara berurutan.',
        )
      }
      if (error.code === '42501' && action === 'draw_question') {
        throw new Error(
          'Akses guest untuk mengacak pertanyaan belum aktif. Jalankan migration 20261211000009_guest_question_draw.sql.',
        )
      }
      throw error
    }

    const row = Array.isArray(data) ? data[0] : null
    if (!row) throw new SessionConflictError()
    if (!row.state || !Number.isSafeInteger(row.revision)) {
      throw new Error('Supabase tidak mengembalikan state guest yang valid.')
    }

    return {
      session: new DinnerPartySession(row.state),
      revision: row.revision,
    }
  }

  watchShared(onSession, onStatus) {
    const watcher = { onSession, onStatus }
    this.sharedWatchers.add(watcher)

    if (this.sharedChannelCleanupTimer !== null) {
      clearTimeout(this.sharedChannelCleanupTimer)
      this.sharedChannelCleanupTimer = null
    }

    if (!this.sharedChannel) {
      this.sharedChannel = this.client
        .channel('christmas-dinner-session')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'christmas_dinner_sessions',
            filter: `id=eq.${SHARED_SESSION_ID}`,
          },
          ({ new: row }) => {
            const update = {
              session: new DinnerPartySession(row.state),
              revision: row.revision,
            }
            this.sharedWatchers.forEach((current) => current.onSession(update))
          },
        )
        .subscribe((status) => {
          this.sharedWatchers.forEach((current) => current.onStatus(status))
        })
    }

    return () => {
      this.sharedWatchers.delete(watcher)
      if (this.sharedWatchers.size > 0 || !this.sharedChannel) return

      // Avoid tearing down the socket during React StrictMode's immediate remount.
      this.sharedChannelCleanupTimer = setTimeout(() => {
        this.sharedChannelCleanupTimer = null
        if (this.sharedWatchers.size > 0 || !this.sharedChannel) return

        const channel = this.sharedChannel
        this.sharedChannel = null
        void this.client.removeChannel(channel)
      }, 100)
    }
  }

  async getAuthSession() {
    const { data, error } = await this.client.auth.getSession()
    if (error) throw error
    return data.session?.user ?? null
  }

  listenToAuth(onChange) {
    const {
      data: { subscription },
    } = this.client.auth.onAuthStateChange((_event, session) => {
      onChange(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }

  async signIn(email, password) {
    const { error } = await this.client.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async signOut() {
    const { error } = await this.client.auth.signOut()
    if (error) throw error
  }

  async isCurrentUserAdmin() {
    const { data, error } = await this.client.rpc('is_christmas_dinner_admin')
    if (error) throw error
    return data === true
  }
}

export const dinnerPartyRepository = new DinnerPartyRepository()
