import { useState, useEffect, useCallback, useRef } from 'react'
import type { ClientPage, ClientSummary } from './types'
import { EMPTY_FIELDS, EMPTY_ITEM } from './types'
import Sidebar from './components/Sidebar'
import ClientEditor from './components/ClientEditor'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildPdfHtml(client: ClientPage): string {
  const f = client.fields
  const itemsHtml = client.items
    .filter((item) => item.description || item.dimensions || item.quantity || item.value)
    .map(
      (item) => `<tr>
      <td>${esc(item.description)}</td>
      <td>${esc(item.dimensions)}</td>
      <td style="text-align:center">${esc(item.quantity)}</td>
      <td style="text-align:right">${esc(item.value)}</td>
    </tr>`
    )
    .join('')

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; padding: 20px; color: #1f2937; font-size: 11px; }
  .header { text-align: center; font-size: 14px; font-weight: bold; border: 2px solid #333;
    padding: 6px; margin-bottom: 10px; }
  .row { display: flex; gap: 8px; margin-bottom: 6px; }
  .field { flex: 1; }
  .field.narrow { flex: 0.5; }
  .field label { display: block; font-size: 8px; font-weight: bold; color: #6b7280; margin-bottom: 1px; }
  .field .value { border: 1px solid #d1d5db; padding: 4px 6px; min-height: 22px; font-size: 11px; border-radius: 2px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; }
  th, td { border: 1px solid #d1d5db; padding: 3px 6px; font-size: 10px; text-align: left; }
  th { background: #f3f4f6; font-size: 8px; font-weight: bold; color: #6b7280; }
  .totals { margin-top: 8px; }
  .drawing-section { margin: 8px 0; }
  .drawing-section label { display: block; font-size: 8px; font-weight: bold; color: #6b7280; margin-bottom: 3px; }
  .drawing-section img { border: 1px solid #d1d5db; max-width: 100%; height: auto; }
</style></head><body>
  <div class="header">ΔΕΛΤΙΟ ΠΕΛΑΤΗ</div>
  <div class="row">
    <div class="field"><label>ΕΠΩΝΥΜΙΑ</label><div class="value">${esc(f.name)}</div></div>
    <div class="field narrow"><label>ΗΜ/ΝΙΑ</label><div class="value">${esc(f.date)}</div></div>
  </div>
  <div class="row">
    <div class="field"><label>ΕΠΑΓΓΕΛΜΑ</label><div class="value">${esc(f.profession)}</div></div>
    <div class="field narrow"><label>ΑΦΜ</label><div class="value">${esc(f.taxId)}</div></div>
    <div class="field narrow"><label>ΔΟΥ</label><div class="value">${esc(f.taxOffice)}</div></div>
  </div>
  <div class="row">
    <div class="field narrow"><label>ΠΟΛΗ</label><div class="value">${esc(f.city)}</div></div>
    <div class="field"><label>ΔΙΕΥΘΥΝΣΗ</label><div class="value">${esc(f.address)}</div></div>
    <div class="field narrow"><label>ΟΡΟΦΟΣ</label><div class="value">${esc(f.floor)}</div></div>
  </div>
  <div class="row">
    <div class="field"><label>ΤΗΛΕΦΩΝΟ</label><div class="value">${esc(f.telephone)}</div></div>
    <div class="field"><label>ΚΙΝΗΤΟ</label><div class="value">${esc(f.mobile)}</div></div>
    <div class="field"><label>EMAIL</label><div class="value">${esc(f.email)}</div></div>
  </div>
  <table>
    <thead><tr>
      <th>ΠΕΡΙΓΡΑΦΗ ΑΓΑΘΩΝ</th><th>ΔΙΑΣΤΑΣΕΙΣ</th><th>ΤΕΜ.</th><th>ΑΞΙΑ</th>
    </tr></thead>
    <tbody>${itemsHtml || '<tr><td colspan="4">&nbsp;</td></tr>'}</tbody>
  </table>
  <div class="row totals">
    <div class="field"><label>ΣΥΝΟΛΙΚΗ ΑΞΙΑ</label><div class="value">${esc(f.totalValue)}</div></div>
    <div class="field"><label>ΠΡΟΚΑΤΑΒΟΛΗ</label><div class="value">${esc(f.deposit)}</div></div>
    <div class="field"><label>ΥΠΟΛΟΙΠΟ</label><div class="value">${esc(f.balance)}</div></div>
  </div>
  <div class="row">
    <div class="field"><label>ΤΡΟΠΟΣ ΠΛΗΡΩΜΗΣ</label><div class="value">${esc(f.paymentMethod)}${f.receipt ? ' | ΑΠΟΔΕΙΞΗ' : ''}${f.invoice ? ' | ΤΙΜΟΛΟΓΙΟ' : ''}</div></div>
    <div class="field"><label>ΧΡΟΝΟΣ ΠΑΡΑΔΟΣΗΣ</label><div class="value">${esc(f.deliveryTime)}</div></div>
  </div>
  ${client.drawing ? `<div class="drawing-section"><label>ΣΧΕΔΙΟ - ΠΕΡΙΓΡΑΦΗ</label><img src="${client.drawing}" /></div>` : ''}
</body></html>`
}

export default function App(): React.JSX.Element {
  const [years, setYears] = useState<number[]>([])
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())
  const [clients, setClients] = useState<ClientSummary[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [currentClient, setCurrentClient] = useState<ClientPage | null>(null)
  const [searchResults, setSearchResults] = useState<ClientSummary[] | null>(null)
  const [status, setStatus] = useState('')

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    window.api.getYears().then((yrs) => {
      setYears(yrs)
      if (yrs.length > 0 && !yrs.includes(selectedYear)) {
        setSelectedYear(yrs[0])
      }
    })
  }, [])

  useEffect(() => {
    window.api.getClients(selectedYear).then(setClients)
  }, [selectedYear])

  useEffect(() => {
    if (!selectedClientId) {
      setCurrentClient(null)
      return
    }
    const clientSummary = (searchResults ?? clients).find((c) => c.id === selectedClientId)
    const year = clientSummary?.year ?? selectedYear
    window.api.getClient(year, selectedClientId).then((data) => {
      setCurrentClient(data)
    })
  }, [selectedClientId])

  const refreshClients = useCallback(async (): Promise<void> => {
    const list = await window.api.getClients(selectedYear)
    setClients(list)
    const yrs = await window.api.getYears()
    setYears(yrs)
  }, [selectedYear])

  const handleClientChange = useCallback(
    (updated: ClientPage): void => {
      setCurrentClient(updated)
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(async () => {
        await window.api.saveClient(updated)
        await refreshClients()
        showStatus('Saved')
      }, 600)
    },
    [refreshClients]
  )

  const handleNewClient = useCallback(async (): Promise<void> => {
    const now = new Date().toISOString()
    const newClient: ClientPage = {
      id: generateId(),
      year: selectedYear,
      createdAt: now,
      updatedAt: now,
      fields: { ...EMPTY_FIELDS, date: new Date().toISOString().split('T')[0] },
      items: [{ ...EMPTY_ITEM }],
      drawing: ''
    }
    await window.api.saveClient(newClient)
    await refreshClients()
    setSelectedClientId(newClient.id)
    setSearchResults(null)
  }, [selectedYear, refreshClients])

  const handleDeleteClient = useCallback(
    async (id: string): Promise<void> => {
      const clientSummary = clients.find((c) => c.id === id)
      const year = clientSummary?.year ?? selectedYear
      await window.api.deleteClient(year, id)
      if (selectedClientId === id) {
        setSelectedClientId(null)
        setCurrentClient(null)
      }
      await refreshClients()
      showStatus('Client deleted')
    },
    [clients, selectedYear, selectedClientId, refreshClients]
  )

  const handleSearch = useCallback(
    async (text: string, dateFrom: string, dateTo: string): Promise<void> => {
      const results = await window.api.searchClients({
        text: text || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined
      })
      setSearchResults(results)
    },
    []
  )

  const handleClearSearch = useCallback((): void => {
    setSearchResults(null)
  }, [])

  const handleExportPDF = useCallback(async (): Promise<void> => {
    if (!currentClient) return
    const html = buildPdfHtml(currentClient)
    const success = await window.api.exportPDF(html)
    if (success) showStatus('PDF exported')
  }, [currentClient])

  const handleBackup = useCallback(async (): Promise<void> => {
    const path = await window.api.createBackup()
    if (path) showStatus('Backup saved')
  }, [])

  const handleRestore = useCallback(async (): Promise<void> => {
    const success = await window.api.restoreBackup()
    if (success) {
      await refreshClients()
      showStatus('Backup restored')
    }
  }, [refreshClients])

  const showStatus = (msg: string): void => {
    setStatus(msg)
    setTimeout(() => setStatus(''), 3000)
  }

  return (
    <div className="app-layout">
      <Sidebar
        years={years}
        selectedYear={selectedYear}
        clients={clients}
        selectedClientId={selectedClientId}
        onSelectYear={(year) => {
          setSelectedYear(year)
          setSelectedClientId(null)
          setCurrentClient(null)
          setSearchResults(null)
        }}
        onSelectClient={(id) => setSelectedClientId(id)}
        onNewClient={handleNewClient}
        onDeleteClient={handleDeleteClient}
        onSearch={handleSearch}
        searchResults={searchResults}
        onClearSearch={handleClearSearch}
        onBackup={handleBackup}
        onRestore={handleRestore}
      />

      <main className="main-content">
        {currentClient ? (
          <ClientEditor
            client={currentClient}
            onChange={handleClientChange}
            onExportPDF={handleExportPDF}
          />
        ) : (
          <div className="empty-state">
            <h2>Select a client or create a new one</h2>
            <p>Choose a client from the sidebar to view and edit their record.</p>
          </div>
        )}
      </main>

      {status && <div className="status-toast">{status}</div>}
    </div>
  )
}
