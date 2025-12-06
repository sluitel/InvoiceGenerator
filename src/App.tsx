import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './App.css'

type InvoiceItem = {
  id: string
  description: string
  detail: string
  quantity: string
  unitLabel: string
  unitPrice: string
}

type InvoiceData = {
  invoiceNumber: string
  companyName: string
  companyPhone: string
  companyEmail: string
  companyAddress: string
  clientName: string
  clientAddress: string
  issueDate: string
  dueDate: string
  currency: string
  notes: string
  items: InvoiceItem[]
}

const createItem = (): InvoiceItem => ({
  id: crypto.randomUUID?.() ?? `item-${Math.random().toString(36).slice(2, 9)}`,
  description: '',
  detail: '',
  quantity: '1',
  unitLabel: 'hours',
  unitPrice: '0.00',
})

const defaultInvoice: InvoiceData = {
  invoiceNumber: '005',
  companyName: 'Concept to App LLC',
  companyPhone: '443-856-5567',
  companyEmail: 'luitel@me.com',
  companyAddress: '',
  clientName: 'MARA Holdings, Inc.',
  clientAddress: '',
  issueDate: '2025-10-26',
  dueDate: '2025-11-26',
  currency: 'USD',
  notes: '',
  items: [
    {
      id: 'item-1',
      description: 'Software Development for the WIP platform',
      detail: 'October 1 - October 31',
      quantity: '80',
      unitLabel: 'hours',
      unitPrice: '187.50',
    },
  ],
}

const formatDate = (value: string) => {
  if (!value) return ''
  const parts = value.split('-')
  if (parts.length !== 3) return value
  const [year, month, day] = parts
  return `${month}/${day}/${year}`
}

function App() {
  const [invoice, setInvoice] = useState<InvoiceData>(defaultInvoice)
  const [isExporting, setIsExporting] = useState(false)
  const invoiceRef = useRef<HTMLDivElement>(null)

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: invoice.currency || 'USD',
      }),
    [invoice.currency],
  )

  const computeTotal = () =>
    invoice.items.reduce((total, item) => {
      const quantity = parseFloat(item.quantity || '0')
      const unitPrice = parseFloat(item.unitPrice || '0')
      if (Number.isNaN(quantity) || Number.isNaN(unitPrice)) {
        return total
      }
      return total + quantity * unitPrice
    }, 0)

  const totalAmount = useMemo(() => computeTotal(), [invoice.items])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  const handleFieldChange =
    (field: keyof InvoiceData) =>
      (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setInvoice((prev) => ({ ...prev, [field]: event.target.value }))
      }

  const handleItemChange =
    (id: string, field: keyof InvoiceItem) =>
      (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = event.target.value
        setInvoice((prev) => ({
          ...prev,
          items: prev.items.map((item) =>
            item.id === id ? { ...item, [field]: value } : item,
          ),
        }))
      }

  const addItem = () => {
    setInvoice((prev) => ({
      ...prev,
      items: [...prev.items, createItem()],
    }))
  }

  const removeItem = (id: string) => {
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }))
  }

  const formatCurrency = (value: number) => currencyFormatter.format(value || 0)

  const handleDownload = async () => {
    if (!invoiceRef.current) return

    try {
      setIsExporting(true)
      const element = invoiceRef.current
      const scale = Math.min(3, window.devicePixelRatio || 2)
      const canvas = await html2canvas(element, {
        scale,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      })
      const imageData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'letter',
      })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const canvasWidth = canvas.width
      const canvasHeight = canvas.height
      const ratio = Math.min(pageWidth / canvasWidth, pageHeight / canvasHeight)
      const imageWidth = canvasWidth * ratio
      const imageHeight = canvasHeight * ratio
      const marginX = (pageWidth - imageWidth) / 2
      const marginY = (pageHeight - imageHeight) / 2

      pdf.addImage(
        imageData,
        'PNG',
        marginX,
        marginY,
        imageWidth,
        imageHeight,
        undefined,
        'FAST',
      )
      pdf.save(`invoice-${invoice.invoiceNumber || 'draft'}.pdf`)
    } catch (error) {
      console.error(error)
      window.alert('Sorry, something went wrong while creating the PDF.')
    } finally {
      setIsExporting(false)
    }
  }

  const generateInvoice = () => {
    try {
      const currentDate = new Date()
      // Issue Date = Today
      const issueDate = currentDate

      // Due Date = Today + 1 Month
      const dueDate = new Date(currentDate)
      dueDate.setMonth(dueDate.getMonth() + 1)

      // Line Item Detail: Start of current month to End of current month
      // (User said "detail of the line item where it says the start date and end date of the project which is always the first date of the month and the last date of the month")
      // So we still calculate start/end of month for the line item detail, but issue/due dates are different.
      const currentYear = currentDate.getFullYear()
      const currentMonth = currentDate.getMonth()
      const monthStartDate = new Date(currentYear, currentMonth, 1)
      const monthEndDate = new Date(currentYear, currentMonth + 1, 0)

      // Calculate Invoice Number
      // Base: June 2025 (Month 5) = 001
      const baseYear = 2025
      const baseMonth = 5 // June is 5 in 0-indexed months
      const monthDiff = (currentYear - baseYear) * 12 + (currentMonth - baseMonth)
      const invoiceNumValue = monthDiff + 1
      const calculatedInvoiceNumber = invoiceNumValue.toString().padStart(3, '0')

      if (isNaN(issueDate.getTime()) || isNaN(dueDate.getTime())) {
        window.alert('Invalid date calculation.')
        return
      }

      // Format dates as YYYY-MM-DD
      const formatDateForInput = (date: Date) => date.toISOString().split('T')[0]

      const monthName = monthStartDate.toLocaleString('default', { month: 'long' })
      const endDay = monthEndDate.getDate()

      setInvoice(prev => {
        if (!prev || !prev.items) {
          console.error('Previous state is invalid:', prev)
          return prev
        }

        const newItems = prev.items.map(item => ({
          ...item,
          detail: `${monthName} 1 - ${monthName} ${endDay}`
        }))

        return {
          ...prev,
          invoiceNumber: calculatedInvoiceNumber,
          issueDate: formatDateForInput(issueDate),
          dueDate: formatDateForInput(dueDate),
          items: newItems
        }
      })
    } catch (error) {
      console.error('Error generating invoice:', error)
      window.alert('An error occurred while generating the invoice. Check console for details.')
    }
  }

  return (
    <div className="app-shell">
      <div className="app-inner">
        <header className="app-header">
          <h1 className="app-title">Invoice Generator</h1>
          <p className="app-subtitle">
            Update the fields to customize your invoice and preview the result
            instantly.
          </p>
        </header>

        <div className="layout">
          <section className="form-card">
            <div className="quick-generate-section section">
              <h2 className="section-title">Quick Generate</h2>
              <div className="field-grid" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
                <button
                  type="button"
                  className="primary-button"
                  onClick={generateInvoice}
                  style={{ marginBottom: '2px' }}
                >
                  Quick Generate Invoice
                </button>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="editor">
              <div className="section">
                <h2 className="section-title">Invoice Details</h2>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="invoiceNumber">Invoice Number</label>
                    <input
                      id="invoiceNumber"
                      value={invoice.invoiceNumber}
                      onChange={handleFieldChange('invoiceNumber')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="currency">Currency (ISO code)</label>
                    <input
                      id="currency"
                      value={invoice.currency}
                      onChange={handleFieldChange('currency')}
                      placeholder="USD"
                      maxLength={3}
                      className="uppercase"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="issueDate">Date</label>
                    <input
                      id="issueDate"
                      type="date"
                      value={invoice.issueDate}
                      onChange={handleFieldChange('issueDate')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="dueDate">Due Date</label>
                    <input
                      id="dueDate"
                      type="date"
                      value={invoice.dueDate}
                      onChange={handleFieldChange('dueDate')}
                    />
                  </div>
                </div>
              </div>

              <div className="section">
                <h2 className="section-title">Company</h2>
                <div className="field-grid">
                  <div className="field full">
                    <label htmlFor="companyName">Company Name</label>
                    <input
                      id="companyName"
                      value={invoice.companyName}
                      onChange={handleFieldChange('companyName')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="companyPhone">Phone</label>
                    <input
                      id="companyPhone"
                      value={invoice.companyPhone}
                      onChange={handleFieldChange('companyPhone')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="companyEmail">Email</label>
                    <input
                      id="companyEmail"
                      type="email"
                      value={invoice.companyEmail}
                      onChange={handleFieldChange('companyEmail')}
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="companyAddress">Address</label>
                    <textarea
                      id="companyAddress"
                      value={invoice.companyAddress}
                      onChange={handleFieldChange('companyAddress')}
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </div>

              <div className="section">
                <h2 className="section-title">Client</h2>
                <div className="field-grid">
                  <div className="field full">
                    <label htmlFor="clientName">Client Name</label>
                    <input
                      id="clientName"
                      value={invoice.clientName}
                      onChange={handleFieldChange('clientName')}
                    />
                  </div>
                  <div className="field full">
                    <label htmlFor="clientAddress">Client Details</label>
                    <textarea
                      id="clientAddress"
                      value={invoice.clientAddress}
                      onChange={handleFieldChange('clientAddress')}
                      placeholder="Address or point of contact"
                    />
                  </div>
                </div>
              </div>

              <div className="section">
                <h2 className="section-title">Line Items</h2>
                <div className="items-list">
                  {invoice.items.map((item, index) => {
                    const amount =
                      parseFloat(item.quantity || '0') *
                      parseFloat(item.unitPrice || '0')
                    const hasMultiple = invoice.items.length > 1

                    return (
                      <div key={item.id} className="item-card">
                        <div className="item-header">
                          <p className="item-label">
                            Item {index + 1}{' '}
                            {Number.isFinite(amount) && !Number.isNaN(amount)
                              ? `(${formatCurrency(amount || 0)})`
                              : ''}
                          </p>
                          {hasMultiple && (
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => removeItem(item.id)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="field-grid">
                          <div className="field full">
                            <label htmlFor={`description-${item.id}`}>
                              Description
                            </label>
                            <input
                              id={`description-${item.id}`}
                              value={item.description}
                              onChange={handleItemChange(item.id, 'description')}
                              placeholder="e.g. Design sprint"
                            />
                          </div>
                          <div className="field full">
                            <label htmlFor={`detail-${item.id}`}>
                              Detail (optional)
                            </label>
                            <input
                              id={`detail-${item.id}`}
                              value={item.detail}
                              onChange={handleItemChange(item.id, 'detail')}
                              placeholder="e.g. October 1 - October 31"
                            />
                          </div>
                          <div className="field">
                            <label htmlFor={`quantity-${item.id}`}>
                              Quantity
                            </label>
                            <input
                              id={`quantity-${item.id}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.quantity}
                              onChange={handleItemChange(item.id, 'quantity')}
                            />
                          </div>
                          <div className="field">
                            <label htmlFor={`unitLabel-${item.id}`}>
                              Unit Label
                            </label>
                            <input
                              id={`unitLabel-${item.id}`}
                              value={item.unitLabel}
                              onChange={handleItemChange(item.id, 'unitLabel')}
                              placeholder="hours"
                            />
                          </div>
                          <div className="field">
                            <label htmlFor={`unitPrice-${item.id}`}>
                              Unit Price
                            </label>
                            <input
                              id={`unitPrice-${item.id}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={handleItemChange(item.id, 'unitPrice')}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="primary-button"
                  onClick={addItem}
                >
                  Add line item
                </button>
              </div>

              <div className="section">
                <h2 className="section-title">Notes</h2>
                <div className="field">
                  <label htmlFor="notes">Footer note</label>
                  <textarea
                    id="notes"
                    value={invoice.notes}
                    onChange={handleFieldChange('notes')}
                    placeholder="Add payment instructions or other notes"
                  />
                </div>
              </div>
            </form>
          </section>

          <section className="preview-panel">
            <div className="invoice-preview" ref={invoiceRef}>
              <div className="invoice-header">
                <div>
                  <p className="invoice-label">
                    Invoice Number: {invoice.invoiceNumber || '—'}
                  </p>
                  <h2 className="company-name">
                    {invoice.companyName || 'Your Company'}
                  </h2>
                  <div className="company-contact">
                    {invoice.companyPhone && <div>{invoice.companyPhone}</div>}
                    {invoice.companyEmail && <div>{invoice.companyEmail}</div>}
                    {invoice.companyAddress && (
                      <div className="company-address">
                        {invoice.companyAddress}
                      </div>
                    )}
                  </div>
                </div>
                <div className="invoice-meta">
                  <div className="meta-row">
                    <span className="meta-label">Date:</span>
                    <span>{formatDate(invoice.issueDate) || '—'}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-label">Due Date:</span>
                    <span>{formatDate(invoice.dueDate) || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="bill-to">
                <div>
                  <p className="bill-label">Bill To:</p>
                  <p className="bill-name">
                    {invoice.clientName || 'Client name'}
                  </p>
                  {invoice.clientAddress && (
                    <p className="bill-address">{invoice.clientAddress}</p>
                  )}
                </div>
              </div>

              <div className="line-items">
                <div className="table-head">
                  <span>Description</span>
                  <span>Quantity</span>
                  <span>Unit price</span>
                  <span>Amount</span>
                </div>

                {invoice.items.map((item) => {
                  const quantity = parseFloat(item.quantity || '0')
                  const unitPrice = parseFloat(item.unitPrice || '0')
                  const amount =
                    Number.isNaN(quantity) || Number.isNaN(unitPrice)
                      ? 0
                      : quantity * unitPrice

                  return (
                    <div className="table-row" key={item.id}>
                      <div>
                        <p className="item-title">
                          {item.description || 'Item description'}
                        </p>
                        {item.detail && (
                          <p className="item-detail">{item.detail}</p>
                        )}
                      </div>
                      <span className="table-value">
                        {item.quantity
                          ? `${item.quantity} ${item.unitLabel ? item.unitLabel : ''
                            }`.trim()
                          : '—'}
                      </span>
                      <span className="table-value">
                        {item.unitPrice
                          ? formatCurrency(unitPrice)
                          : formatCurrency(0)}
                      </span>
                      <span className="table-value">
                        {formatCurrency(amount)}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="summary">
                <div className="summary-line">
                  <span>Total:</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
                <div className="summary-line balance">
                  <span>Balance Due:</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              {invoice.notes && (
                <div className="notes">
                  <span className="notes-label">Notes</span>
                  <p>{invoice.notes}</p>
                </div>
              )}
            </div>
            <button
              type="button"
              className="export-button"
              onClick={handleDownload}
              disabled={isExporting}
            >
              {isExporting ? 'Preparing PDF...' : 'Download PDF'}
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}

export default App
