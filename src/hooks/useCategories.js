import { useMemo } from 'react'
import { useTable } from './useTable.js'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../lib/categories.js'

// Merges the built-in defaults with whatever the person has added themselves
// in Settings, per type ('expense' | 'income').
export function useCategories(type) {
  const { rows, insert, remove, loading } = useTable('categories')
  const defaults = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const custom = useMemo(() => rows.filter((c) => c.type === type).map((c) => c.name), [rows, type])
  const all = useMemo(() => [...defaults, ...custom.filter((c) => !defaults.includes(c))], [defaults, custom])

  return {
    categories: all,
    customCategories: rows.filter((c) => c.type === type),
    addCategory: (name) => insert({ name: name.trim(), type }),
    removeCategory: remove,
    loading,
  }
}
