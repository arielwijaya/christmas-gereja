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

  if (isMissingTable) {
    return [
      'Tabel sesi belum ditemukan pada Data API Supabase.',
      'Pastikan URL aplikasi menunjuk ke project yang benar, lalu jalankan seluruh file supabase/migrations/20261211000000_shared_dinner_session.sql di SQL Editor project tersebut.',
      "Jika tabel sudah ada, pastikan schema public diekspos di Integrations > Data API, lalu jalankan: NOTIFY pgrst, 'reload schema';",
    ].join('\n\n')
  }

  return `Tidak dapat memuat sesi bersama dari Supabase: ${message}`
}

export class DinnerPartyRepository {
  constructor(storage = null, client = supabaseClient) {
    this.storage = storage
    this.client = client
    this.isCloudEnabled = isSupabaseConfigured && Boolean(client)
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
    const { data, error } = await this.client
      .from('christmas_dinner_sessions')
      .select('state, revision')
      .eq('id', SHARED_SESSION_ID)
      .single()

    if (error) throw error

    return {
      session: new DinnerPartySession(data.state),
      revision: data.revision,
    }
  }

  async saveShared(session, revision) {
    const { data, error } = await this.client
      .from('christmas_dinner_sessions')
      .update({
        state: session.toJSON(),
        revision: revision + 1,
      })
      .eq('id', SHARED_SESSION_ID)
      .eq('revision', revision)
      .select('revision')
      .maybeSingle()

    if (error) throw error
    if (!data) throw new SessionConflictError()

    return data.revision
  }

  watchShared(onSession, onStatus) {
    const channel = this.client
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
          onSession({
            session: new DinnerPartySession(row.state),
            revision: row.revision,
          })
        },
      )
      .subscribe(onStatus)

    return () => {
      void this.client.removeChannel(channel)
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
