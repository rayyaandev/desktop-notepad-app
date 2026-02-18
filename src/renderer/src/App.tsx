import { useState, useEffect, useCallback, useRef } from 'react'
import type { ClientPage, ClientSummary } from './types'
import { EMPTY_FIELDS, EMPTY_ITEM } from './types'
import Sidebar from './components/Sidebar'
import ClientEditor from './components/ClientEditor'
import templateBg from './assets/template.png'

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

/** Convert an image URL to a base64 data URL for embedding in PDF HTML */
async function imageUrlToBase64(url: string): Promise<string> {
  const res = await fetch(url)
  const blob = await res.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = (): void => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/** Parse stored date to DD, MM, YYYY parts */
function parseDateParts(date: string): { dd: string; mm: string; yyyy: string } {
  let digits = date.replace(/\D/g, '')
  const isoMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) digits = `${isoMatch[3]}${isoMatch[2]}${isoMatch[1]}`
  return { dd: digits.slice(0, 2), mm: digits.slice(2, 4), yyyy: digits.slice(4, 8) }
}

function buildPdfHtml(client: ClientPage, templateBase64: string): string {
  const f = client.fields
  const { dd, mm, yyyy } = parseDateParts(f.date)

  const goodsRowsHtml = Array.from({ length: 8 }, (_, i) => {
    const item = client.items[i] || { description: '', dimensions: '', quantity: '', value: '' }
    return `<div class="goods-row">
      <span class="goods-desc">${esc(item.description)}</span>
      <span class="goods-dim">${esc(item.dimensions)}</span>
      <span class="goods-qty">${esc(item.quantity)}</span>
      <span class="goods-val">${esc(item.value)}</span>
    </div>`
  }).join('')

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  @page { margin: 0; }
  body { margin: 0; padding: 0; }
  .page {
    position: relative;
    width: 100vw;
    height: 100vh;
    background-image: url('${templateBase64}');
    background-size: 100% 100%;
    background-repeat: no-repeat;
    font-family: Arial, sans-serif;
    font-size: 18px;
    font-weight: 500;
    color: #1f2937;
  }
  .f {
    position: absolute;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    padding: 0 4px;
    font-size: 18px;
  }
  .date-f { letter-spacing: 6px; text-align: center; }

  /* Date: DD / MM / YYYY */
  .date-dd   { top: 2.1%; left: 14.5%; width: 6%; }
  .date-mm   { top: 2.1%; left: 22%; width: 6%; }
  .date-yyyy { top: 2.1%; left: 29.5%; width: 11%; }
  /* Row 1 */
  .name       { top: 6.3%; left: 17%; width: 76%; }
  /* Row 2 */
  .profession { top: 10%; left: 17%; width: 31%; }
  .taxid      { top: 10%; left: 54%; width: 16%; }
  .taxoffice  { top: 10%; left: 75%; width: 18%; }
  /* Row 3 */
  .city       { top: 14%; left: 13%; width: 23%; }
  .address    { top: 14%; left: 47%; width: 29%; }
  .floor      { top: 14%; left: 85%; width: 8%; }
  /* Row 4 */
  .telephone  { top: 17.8%; left: 17%; width: 15%; }
  .mobile     { top: 17.8%; left: 40%; width: 24%; }
  .email      { top: 17.8%; left: 71%; width: 22%; }
  /* Goods */
  .goods-area {
    position: absolute;
    top: 26%; left: 5%; width: 89%; height: 32%;
    display: flex; flex-direction: column;
  }
  .goods-row {
    display: flex; align-items: center;
    height: 10.8%;
    font-size: 20px; font-weight: 500;
  }
  .goods-desc { width: 68%; padding: 0 6px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .goods-dim  { width: 14%; padding: 0 6px; }
  .goods-qty  { width: 7%; text-align: center; }
  .goods-val  { width: 11%; text-align: right; padding: 0 6px; }
  /* Bottom section */
  .total    { top: 54.8%; left: 18%; width: 18%; }
  .deposit  { top: 54.8%; left: 49%; width: 15%; }
  .balance  { top: 54.8%; left: 77%; width: 17%; }
  .payment  { top: 59.4%; left: 25.5%; width: 19.1%; }
  .receipt  { top: 59.4%; left: 61.5%; font-size: 18px; }
  .invoice  { top: 59.4%; left: 84.5%; font-size: 18px; }
  .delivery { top: 63.8%; left: 25.5%; width: 69%; }
  /* Drawing */
  .drawing {
    position: absolute;
    top: 70%; left: 6%; width: 88%; height: 19%;
    object-fit: contain;
  }
</style></head><body>
<div class="page">
  <span class="f date-f date-dd">${esc(dd)}</span>
  <span class="f date-f date-mm">${esc(mm)}</span>
  <span class="f date-f date-yyyy">${esc(yyyy)}</span>
  <span class="f name">${esc(f.name)}</span>
  <span class="f profession">${esc(f.profession)}</span>
  <span class="f taxid">${esc(f.taxId)}</span>
  <span class="f taxoffice">${esc(f.taxOffice)}</span>
  <span class="f city">${esc(f.city)}</span>
  <span class="f address">${esc(f.address)}</span>
  <span class="f floor">${esc(f.floor)}</span>
  <span class="f telephone">${esc(f.telephone)}</span>
  <span class="f mobile">${esc(f.mobile)}</span>
  <span class="f email">${esc(f.email)}</span>
  <div class="goods-area">${goodsRowsHtml}</div>
  <span class="f total">${esc(f.totalValue)}</span>
  <span class="f deposit">${esc(f.deposit)}</span>
  <span class="f balance">${esc(f.balance)}</span>
  <span class="f payment">${esc(f.paymentMethod)}</span>
  <span class="f receipt">${f.receipt ? '✓' : ''}</span>
  <span class="f invoice">${f.invoice ? '✓' : ''}</span>
  <span class="f delivery">${esc(f.deliveryTime)}</span>
  ${client.drawing ? `<img class="drawing" src="${client.drawing}" />` : ''}
</div>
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
    const templateBase64 = await imageUrlToBase64(templateBg)
    const html = buildPdfHtml(currentClient, templateBase64)
    const { dd, mm, yyyy } = parseDateParts(currentClient.fields.date)
    const clientName = currentClient.fields.name || 'Client'
    const fileName = `${clientName}-${dd}-${mm}-${yyyy}.pdf`
    const success = await window.api.exportPDF(html, fileName)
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
