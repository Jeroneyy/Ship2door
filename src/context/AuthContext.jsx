import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext({})
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (userId) => {
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
      console.log('Profile fetch:', { data, error })
      if (data) {
        setProfile(data)
        return data
      }
      // Profile doesn't exist yet — create it
      if (error && error.code === 'PGRST116') {
        console.log('Profile not found, creating...')
        const { data: newProfile } = await supabase.from('profiles').upsert({
          id: userId,
          full_name: '',
          phone: '',
          address: '',
          city: 'Bohol',
          role: 'customer'
        }).select().single()
        if (newProfile) setProfile(newProfile)
        return newProfile
      }
      return null
    } catch (e) {
      console.error('Profile fetch error:', e)
      return null
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [fetchProfile])

  const signUp = async (email, password, metadata) => {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: metadata,
        emailRedirectTo: window.location.origin
      }
    })
    console.log('Signup response:', { data, error })
    if (error) throw error
    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: metadata.full_name || '',
        phone: metadata.phone || '',
        address: metadata.address || '',
        city: metadata.city || 'Bohol',
        role: 'customer'
      })
      if (profileError) console.error('Profile creation error:', profileError)
    }
    return data
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  const updateProfile = async (updates) => {
    if (!user) return
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single()
    if (error) throw error
    setProfile(data)
    return data
  }

  const isAdmin = profile?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, signUp, signIn, signOut, updateProfile, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
