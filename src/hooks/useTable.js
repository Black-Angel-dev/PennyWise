import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth.jsx'

export function useTable(table, { orderBy = 'created_at', ascending = false } = {}) {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error: err } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', user.id)
      .order(orderBy, { ascending })
    if (err) setError(err.message)
    else setRows(data || [])
    setLoading(false)
  }, [table, user, orderBy, ascending])

  useEffect(() => { refresh() }, [refresh])

  const insert = useCallback(async (row) => {
    const { data, error: err } = await supabase
      .from(table)
      .insert([{ ...row, user_id: user.id }])
      .select()
    if (err) throw err
    setRows((r) => [...(data || []), ...r])
    return data?.[0]
  }, [table, user])

  const update = useCallback(async (id, patch) => {
    const { data, error: err } = await supabase
      .from(table)
      .update(patch)
      .eq('id', id)
      .select()
    if (err) throw err
    setRows((r) => r.map((row) => (row.id === id ? data[0] : row)))
    return data?.[0]
  }, [table])

  const remove = useCallback(async (id) => {
    const { error: err } = await supabase.from(table).delete().eq('id', id)
    if (err) throw err
    setRows((r) => r.filter((row) => row.id !== id))
  }, [table])

  return { rows, loading, error, refresh, insert, update, remove }
}
