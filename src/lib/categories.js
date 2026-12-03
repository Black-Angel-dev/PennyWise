export const EXPENSE_CATEGORIES = [
  'Ingredients', 'Rent', 'Logistics', 'Utilities', 'Salaries', 'Marketing', 'Equipment', 'Other',
]
export const INCOME_CATEGORIES = [
  'Sales', 'Services', 'Investment', 'Loan', 'Grant', 'Other',
]
export function formatNaira(amount) {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount || 0)
}

export function guessCategoryFromText(text = '', isIncome = false) {
  const t = text.toLowerCase()
  if (isIncome) {
    if (t.includes('sale') || t.includes('pos') || t.includes('transfer in')) return 'Sales'
    if (t.includes('loan')) return 'Loan'
    if (t.includes('grant')) return 'Grant'
    return 'Other'
  }
  if (t.includes('rent')) return 'Rent'
  if (t.includes('fuel') || t.includes('transport') || t.includes('logistics') || t.includes('uber') || t.includes('bolt')) return 'Logistics'
  if (t.includes('electric') || t.includes('nepa') || t.includes('water') || t.includes('phcn')) return 'Utilities'
  if (t.includes('salary') || t.includes('wage') || t.includes('payroll')) return 'Salaries'
  if (t.includes('ad') || t.includes('promo') || t.includes('marketing')) return 'Marketing'
  return 'Other'
}
