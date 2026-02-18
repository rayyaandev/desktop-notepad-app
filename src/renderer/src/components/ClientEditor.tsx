import { useCallback, useRef } from 'react'
import type { ClientPage, ClientFields, GoodsItem } from '../types'
import { EMPTY_ITEM } from '../types'

/** Convert stored date to DDMMYYYY digits string */
function toDisplayDate(value: string): string {
  // Already DDMMYYYY (8 digits, no dashes)
  if (/^\d{8}$/.test(value)) return value
  // Old format YYYY-MM-DD → DDMMYYYY
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (match) return `${match[3]}${match[2]}${match[1]}`
  // Fallback: strip non-digits
  return value.replace(/\D/g, '').slice(0, 8)
}

/** Extract DD, MM, YYYY segments from an 8-digit date string */
function dateParts(digits: string): { dd: string; mm: string; yyyy: string } {
  return {
    dd: digits.slice(0, 2),
    mm: digits.slice(2, 4),
    yyyy: digits.slice(4, 8)
  }
}
import DrawingCanvas from './DrawingCanvas'
import templateBg from '../assets/template.png'

interface ClientEditorProps {
  client: ClientPage
  onChange: (client: ClientPage) => void
  onExportPDF: () => void
}

export default function ClientEditor({
  client,
  onChange,
  onExportPDF
}: ClientEditorProps): React.JSX.Element {
  const mmRef = useRef<HTMLInputElement>(null)
  const yyyyRef = useRef<HTMLInputElement>(null)
  const datePickerRef = useRef<HTMLInputElement>(null)

  const updateField = useCallback(
    (field: keyof ClientFields, value: string | boolean): void => {
      onChange({
        ...client,
        fields: { ...client.fields, [field]: value }
      })
    },
    [client, onChange]
  )

  const updateItem = useCallback(
    (index: number, field: keyof GoodsItem, value: string): void => {
      const newItems = Array.from({ length: 8 }, (_, i) => client.items[i] || { ...EMPTY_ITEM })
      newItems[index] = { ...newItems[index], [field]: value }
      onChange({ ...client, items: newItems })
    },
    [client, onChange]
  )

  const updateDrawing = useCallback(
    (dataUrl: string): void => {
      onChange({ ...client, drawing: dataUrl })
    },
    [client, onChange]
  )

  return (
    <div className="client-editor">
      <div className="editor-header">
        <h2 className="editor-title">{client.fields.name || 'New Client'}</h2>
        <button className="btn btn-primary" onClick={onExportPDF}>
          Export PDF
        </button>
      </div>

      <div className="template-page" style={{ backgroundImage: `url(${templateBg})` }}>
        {/* ΗΜ/ΝΙΑ - Date (DD/MM/YYYY) as 3 aligned inputs */}
        {(() => {
          const digits = toDisplayDate(client.fields.date)
          const { dd, mm, yyyy } = dateParts(digits)

          const handleDateChange = (
            segment: 'dd' | 'mm' | 'yyyy',
            raw: string,
            maxLen: number,
            nextRef?: React.RefObject<HTMLInputElement | null>
          ): void => {
            const val = raw.replace(/\D/g, '').slice(0, maxLen)
            const parts = dateParts(digits)
            parts[segment] = val
            const combined = (parts.dd + parts.mm + parts.yyyy).slice(0, 8)
            updateField('date', combined)
            if (val.length === maxLen && nextRef?.current) {
              nextRef.current.focus()
            }
          }

          return (
            <>
              <input
                className="tpl-field tpl-date-dd"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="DD"
                value={dd}
                onChange={(e) => handleDateChange('dd', e.target.value, 2, mmRef)}
              />
              <input
                ref={mmRef}
                className="tpl-field tpl-date-mm"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="MM"
                value={mm}
                onChange={(e) => handleDateChange('mm', e.target.value, 2, yyyyRef)}
              />
              <input
                ref={yyyyRef}
                className="tpl-field tpl-date-yyyy"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="YYYY"
                value={yyyy}
                onChange={(e) => handleDateChange('yyyy', e.target.value, 4)}
              />
              <input
                ref={datePickerRef}
                className="tpl-date-picker-native"
                type="date"
                value={
                  yyyy.length === 4 && mm.length === 2 && dd.length === 2
                    ? `${yyyy}-${mm}-${dd}`
                    : ''
                }
                onChange={(e) => {
                  const m = e.target.value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
                  if (m) updateField('date', `${m[3]}${m[2]}${m[1]}`)
                }}
              />
            </>
          )
        })()}

        {/* ΕΠΩΝΥΜΙΑ - Name */}
        <input
          className="tpl-field tpl-name"
          type="text"
          value={client.fields.name}
          onChange={(e) => updateField('name', e.target.value)}
        />

        {/* ΕΠΑΓΓΕΛΜΑ - Profession */}
        <input
          className="tpl-field tpl-profession"
          type="text"
          value={client.fields.profession}
          onChange={(e) => updateField('profession', e.target.value)}
        />

        {/* ΑΦΜ - Tax ID */}
        <input
          className="tpl-field tpl-taxid"
          type="text"
          value={client.fields.taxId}
          onChange={(e) => updateField('taxId', e.target.value)}
        />

        {/* ΔΟΥ - Tax Office */}
        <input
          className="tpl-field tpl-taxoffice"
          type="text"
          value={client.fields.taxOffice}
          onChange={(e) => updateField('taxOffice', e.target.value)}
        />

        {/* ΠΟΛΗ - City */}
        <input
          className="tpl-field tpl-city"
          type="text"
          value={client.fields.city}
          onChange={(e) => updateField('city', e.target.value)}
        />

        {/* ΔΙΕΥΘΥΝΣΗ - Address */}
        <input
          className="tpl-field tpl-address"
          type="text"
          value={client.fields.address}
          onChange={(e) => updateField('address', e.target.value)}
        />

        {/* ΟΡΟΦΟΣ - Floor */}
        <input
          className="tpl-field tpl-floor"
          type="text"
          value={client.fields.floor}
          onChange={(e) => updateField('floor', e.target.value)}
        />

        {/* ΤΗΛΕΦΩΝΟ - Telephone */}
        <input
          className="tpl-field tpl-telephone"
          type="tel"
          value={client.fields.telephone}
          onChange={(e) => updateField('telephone', e.target.value)}
        />

        {/* ΚΙΝΗΤΟ - Mobile */}
        <input
          className="tpl-field tpl-mobile"
          type="tel"
          value={client.fields.mobile}
          onChange={(e) => updateField('mobile', e.target.value)}
        />

        {/* EMAIL */}
        <input
          className="tpl-field tpl-email"
          type="email"
          value={client.fields.email}
          onChange={(e) => updateField('email', e.target.value)}
        />

        {/* ΠΕΡΙΓΡΑΦΗ ΑΓΑΘΩΝ - Goods Table (fixed 8 rows) */}
        <div className="tpl-goods-area">
          {Array.from({ length: 8 }, (_, i) => {
            const item = client.items[i] || { description: '', dimensions: '', quantity: '', value: '' }
            return (
              <div className="tpl-goods-row" key={i}>
                <input
                  className="tpl-goods-desc"
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(i, 'description', e.target.value)}
                />
                <input
                  className="tpl-goods-dim"
                  type="text"
                  value={item.dimensions}
                  onChange={(e) => updateItem(i, 'dimensions', e.target.value)}
                />
                <input
                  className="tpl-goods-qty"
                  type="text"
                  value={item.quantity}
                  onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                />
                <input
                  className="tpl-goods-val"
                  type="text"
                  value={item.value}
                  onChange={(e) => updateItem(i, 'value', e.target.value)}
                />
              </div>
            )
          })}
        </div>

        {/* ΣΥΝΟΛΙΚΗ ΑΞΙΑ - Total */}
        <input
          className="tpl-field tpl-total"
          type="text"
          value={client.fields.totalValue}
          onChange={(e) => updateField('totalValue', e.target.value)}
        />

        {/* ΠΡΟΚΑΤΑΒΟΛΗ - Deposit */}
        <input
          className="tpl-field tpl-deposit"
          type="text"
          value={client.fields.deposit}
          onChange={(e) => updateField('deposit', e.target.value)}
        />

        {/* ΥΠΟΛΟΙΠΟ - Balance */}
        <input
          className="tpl-field tpl-balance"
          type="text"
          value={client.fields.balance}
          onChange={(e) => updateField('balance', e.target.value)}
        />

        {/* ΤΡΟΠΟΣ ΠΛΗΡΩΜΗΣ - Payment Method */}
        <input
          className="tpl-field tpl-payment"
          type="text"
          value={client.fields.paymentMethod}
          onChange={(e) => updateField('paymentMethod', e.target.value)}
        />

        {/* ΑΠΟΔΕΙΞΗ - Receipt checkbox */}
        <input
          className="tpl-checkbox tpl-receipt"
          type="checkbox"
          checked={client.fields.receipt}
          onChange={(e) => updateField('receipt', e.target.checked)}
        />

        {/* ΤΙΜΟΛΟΓΙΟ - Invoice checkbox */}
        <input
          className="tpl-checkbox tpl-invoice"
          type="checkbox"
          checked={client.fields.invoice}
          onChange={(e) => updateField('invoice', e.target.checked)}
        />

        {/* ΧΡΟΝΟΣ ΠΑΡΑΔΟΣΗΣ - Delivery Time */}
        <input
          className="tpl-field tpl-delivery"
          type="text"
          value={client.fields.deliveryTime}
          onChange={(e) => updateField('deliveryTime', e.target.value)}
        />

        {/* ΣΧΕΔΙΟ - ΠΕΡΙΓΡΑΦΗ - Drawing Canvas */}
        <div className="tpl-drawing-area">
          <DrawingCanvas
            key={client.id}
            initialData={client.drawing || undefined}
            onChange={updateDrawing}
          />
        </div>
      </div>
    </div>
  )
}
