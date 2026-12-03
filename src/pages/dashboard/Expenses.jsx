import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import MoneyTracker from '../../components/dashboard/MoneyTracker.jsx'
import { useCategories } from '../../hooks/useCategories.js'

export default function Expenses() {
  const { categories } = useCategories('expense')
  return (
    <DashboardLayout>
      <MoneyTracker table="expenses" categories={categories} kind="expense" accent="var(--pw-coral-400)" />
    </DashboardLayout>
  )
}
