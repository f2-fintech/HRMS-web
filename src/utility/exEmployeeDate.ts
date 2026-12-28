/** Extract creation ISO timestamp from a 24-char MongoDB ObjectId if valid. */
export const getDateFromObjectId = (id?: string): string => {
  if (!id || !/^[a-f\d]{24}$/i.test(id)) return ''

  const seconds = parseInt(id.slice(0, 8), 16)

  if (!Number.isFinite(seconds)) return ''

  return new Date(seconds * 1000).toISOString()
}

export type LeavingDateSource = 'manual' | 'last_worked' | 'none'

/**
 * Resolve an ex-employee's real Date of Leaving:
 * 1) Explicit `leaving_date` set on employee/record
 * 2) Actual `last_working_date` computed from last punch/present attendance
 * 3) Empty string (never fakes account-deletion `createdAt` as leaving date)
 */
export const resolveExEmployeeLeavingDate = (record?: any): string => {
  if (!record) return ''

  const emp = record?.employee_data || record

  return (
    String(emp?.leaving_date || '').trim() ||
    String(record?.leaving_date || '').trim() ||
    String(record?.effective_leaving_date || '').trim() ||
    String(record?.last_working_date || '').trim() ||
    ''
  )
}

export const getLeavingDateSource = (record?: any): LeavingDateSource => {
  if (!record) return 'none'

  const emp = record?.employee_data || record

  if (String(emp?.leaving_date || '').trim() || String(record?.leaving_date || '').trim()) {
    return 'manual'
  }

  if (String(record?.last_working_date || '').trim()) {
    return 'last_worked'
  }

  if (record?.leaving_date_source === 'last_worked') return 'last_worked'

  return 'none'
}

export const toInputDate = (val?: string): string => {
  if (!val) return ''

  const str = String(val)

  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10)

  const d = new Date(str)

  if (Number.isNaN(d.getTime())) return ''

  return d.toISOString().slice(0, 10)
}

export const formatDisplayDate = (val?: string, emptyLabel = 'Not Set'): string => {
  if (!val) return emptyLabel

  const d = new Date(val)

  if (Number.isNaN(d.getTime())) return String(val)

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

export const calculateTenure = (joining?: string, leaving?: string): string => {
  if (!joining || !leaving) return 'N/A'

  const start = new Date(joining)
  const end = new Date(leaving)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 'N/A'

  let years = end.getFullYear() - start.getFullYear()
  let months = end.getMonth() - start.getMonth()
  let days = end.getDate() - start.getDate()

  if (days < 0) {
    months -= 1
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0)

    days += prevMonth.getDate()
  }

  if (months < 0) {
    years -= 1
    months += 12
  }

  const parts: string[] = []

  if (years > 0) parts.push(`${years} yr${years > 1 ? 's' : ''}`)
  if (months > 0) parts.push(`${months} mo${months > 1 ? 's' : ''}`)
  if (parts.length === 0) parts.push(`${days} day${days !== 1 ? 's' : ''}`)

  return parts.join(' ')
}
