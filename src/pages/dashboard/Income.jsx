import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import MoneyTracker from '../../components/dashboard/MoneyTracker.jsx'
import { useCategories } from '../../hooks/useCategories.js'

export default function Income() {
  const { categories } = useCategories('income')
  return (
    <DashboardLayout>
      <MoneyTracker table="income" categories={categories} kind="income" accent="var(--pw-emerald-500)" />
    </DashboardLayout>
  )
}
