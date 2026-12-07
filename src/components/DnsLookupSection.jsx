import { useEffect, useRef, useState } from 'react'
import { DNS_RECORD_TYPES, formatTtl } from '../utils/dnsUtils'
import { AlertIcon, CheckIcon, CopyIcon, GlobeIcon, RefreshIcon } from './Icons'
import SkeletonText from './SkeletonText'

function RecordCopyButton({ value, label }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])

  const canCopy =
    Boolean(value) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  if (!canCopy) return null

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      className="copy-btn"
      data-copied={copied}
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
    >
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

function DnsLookupSection({ dns }) {
  const {
    domainInput,
    updateDomainInput,
    validationError,
    isLoading,
    activeType,
    result,
    apiError,
    isOnline,
    runLookup,
  } = dns

  const inputRef = useRef(null)
  const [copiedAll, setCopiedAll] = useState(false)

  useEffect(() => {
    if (!copiedAll) return undefined
    const timer = setTimeout(() => setCopiedAll(false), 1800)
    return () => clearTimeout(timer)
  }, [copiedAll])

  async function handleSubmit(event) {
    event.preventDefault()
    const ok = await runLookup('ALL')
    if (!ok && validationError !== null) {
      inputRef.current?.focus()
    }
  }

  async function handleTypeLookup(type) {
    const ok = await runLookup(type)
    if (!ok) {
      // Focus input if validation rejected the domain
      if (!domainInput.trim()) {
        inputRef.current?.focus()
      }
    }
  }

  async function handleCopyAllRecords() {
    if (!result?.records?.length || !navigator.clipboard?.writeText) return
    const lines = result.records.map((r) => {
      const prio = r.priority !== null ? ` (priority ${r.priority})` : ''
      return `${r.type}\t${r.value}${prio}\tTTL ${formatTtl(r.ttl)}`
    })
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedAll(true)
    } catch {
      setCopiedAll(false)
    }
  }

  const canCopyAll =
    Boolean(result?.records?.length) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  const describedBy = validationError
    ? 'dns-domain-hint dns-domain-error'
    : 'dns-domain-hint'

  return (
    <section className="section-block" aria-labelledby="dns-lookup-heading">
      <div className="section-header">
        <h2 id="dns-lookup-heading" className="section-title">
          DNS Lookup &amp; Analyzer
        </h2>
        <span className="section-note">
          DNS-over-HTTPS (Cloudflare / Google Public DNS)
        </span>
      </div>

      <div className="dns-panel">
        <search>
          <form
            className="dns-form"
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby="dns-lookup-heading"
          >
            <div className="dns-field-group">
              <label htmlFor="dns-domain-input" className="dns-label">
                Domain Name
              </label>
              <div className="dns-input-row">
                <input
                  ref={inputRef}
                  id="dns-domain-input"
                  name="domain"
                  type="text"
                  className="dns-input mono"
                  value={domainInput}
                  onChange={(e) => updateDomainInput(e.target.value)}
                  placeholder="e.g., cloudflare.com"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={describedBy}
                />

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading || !isOnline}
                  aria-busy={isLoading && activeType === 'ALL'}
                >
                  {isLoading && activeType === 'ALL' ? (
                    <RefreshIcon size={16} className="spin-icon" />
                  ) : (
                    <GlobeIcon size={16} />
                  )}
                  <span>
                    {isLoading && activeType === 'ALL'
                      ? 'Looking up…'
                      : 'Lookup All'}
                  </span>
                </button>
              </div>

              <p id="dns-domain-hint" className="dns-hint">
                Supports A, AAAA, MX, NS, TXT, and CNAME records for public
                hostnames.
              </p>

              {validationError ? (
                <p id="dns-domain-error" className="dns-validation-error" role="alert">
                  {validationError}
                </p>
              ) : null}
            </div>

            <div
              className="dns-type-buttons"
              role="group"
              aria-label="Individual DNS record type lookups"
            >
              {DNS_RECORD_TYPES.map((type) => {
                const isTypeBusy = isLoading && activeType === type
                return (
                  <button
                    key={type}
                    type="button"
                    className={`btn dns-type-btn mono ${
                      result?.requestedType === type ? 'dns-type-active' : ''
                    }`.trim()}
                    onClick={() => handleTypeLookup(type)}
                    disabled={isLoading || !isOnline}
                    aria-busy={isTypeBusy}
                  >
                    {isTypeBusy ? `${type}…` : type}
                  </button>
                )
              })}
            </div>
          </form>
        </search>

        {apiError && !isLoading ? (
          <div className="error-banner" role="alert">
            <div className="error-banner-content">
              <span className="error-banner-icon">
                <AlertIcon size={18} />
              </span>
              <div>
                <p className="error-banner-title">DNS lookup error</p>
                <p className="error-banner-message">{apiError}</p>
              </div>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => runLookup(activeType || 'ALL')}
              disabled={!isOnline || isLoading}
            >
              Retry
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="dns-loading" role="status" aria-live="polite">
            <p className="dns-loading-text">
              Querying {activeType === 'ALL' ? 'all DNS record types' : `${activeType} records`} for{' '}
              <span className="mono">{domainInput}</span>…
            </p>
            <div className="dns-skeleton-rows">
              <SkeletonText width="100%" height="2.25rem" />
              <SkeletonText width="100%" height="2.25rem" />
              <SkeletonText width="82%" height="2.25rem" />
            </div>
          </div>
        ) : result ? (
          <div className="dns-results-area">
            <div className="dns-results-header">
              <div className="dns-results-meta">
                <span className="dns-result-domain mono">{result.domain}</span>
                <span
                  className="card-badge mono"
                  data-tone={result.statusText === 'NXDOMAIN' ? 'warn' : 'ok'}
                >
                  {result.statusText}
                </span>
                <span className="section-note">
                  {result.records.length} record
                  {result.records.length === 1 ? '' : 's'} ({result.requestedType})
                  {result.provider ? ` • via ${result.provider}` : ''}
                </span>
              </div>

              {canCopyAll ? (
                <button
                  type="button"
                  className="copy-btn"
                  data-copied={copiedAll}
                  onClick={handleCopyAllRecords}
                >
                  {copiedAll ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                  <span>{copiedAll ? 'Copied All' : 'Copy All'}</span>
                </button>
              ) : null}
            </div>

            {result.records.length === 0 ? (
              <div className="history-empty">
                <p className="history-empty-title">
                  {result.statusText === 'NXDOMAIN'
                    ? `Domain "${result.domain}" was not found (NXDOMAIN)`
                    : `No ${result.requestedType === 'ALL' ? 'supported' : result.requestedType} records found`}
                </p>
                <p className="history-empty-body">
                  {result.statusText === 'NXDOMAIN'
                    ? 'Double-check the spelling or verify that the domain is registered.'
                    : `The DoH resolver returned 0 ${result.requestedType} records for ${result.domain}.`}
                </p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="dns-table-caption"
                className="dns-table-wrapper"
              >
                <table className="dns-table">
                  <caption id="dns-table-caption" className="visually-hidden">
                    DNS records for {result.domain}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Type</th>
                      <th scope="col">Value</th>
                      <th scope="col">TTL</th>
                      <th scope="col">Priority</th>
                      <th scope="col">Copy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.records.map((record) => (
                      <tr key={record.id}>
                        <th scope="row">
                          <span className="card-badge mono" data-tone="info">
                            {record.type}
                          </span>
                        </th>
                        <td className="dns-value-cell mono">{record.value}</td>
                        <td className="mono">{formatTtl(record.ttl)}</td>
                        <td className="mono">
                          {record.priority !== null ? record.priority : '—'}
                        </td>
                        <td>
                          <RecordCopyButton
                            value={record.value}
                            label={`${record.type} record value`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="history-empty">
            <p className="history-empty-title">Ready for DNS inspection</p>
            <p className="history-empty-body">
              Enter a public domain name above and click <strong>Lookup All</strong>{' '}
              or choose a specific record type (A, AAAA, MX, NS, TXT, CNAME).
            </p>
          </div>
        )}

        <p className="speedtest-disclaimer">
          Note: Browser-based DoH lookups query public recursive resolvers and reflect
          cached public records. Private/split-horizon DNS zones, zone transfers
          (AXFR), and certain authoritative-only records are not accessible from a
          browser client.
        </p>
      </div>
    </section>
  )
}

export default DnsLookupSection
