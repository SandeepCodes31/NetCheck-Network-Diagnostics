import { useEffect, useRef, useState } from 'react'
import { DNS_PROVIDER_OPTIONS } from '../services/dnsService'
import { DNS_RECORD_TYPES, formatTtl } from '../utils/dnsUtils'
import CopyButton from './CopyButton'
import { AlertIcon, CheckIcon, CopyIcon, GlobeIcon, RefreshIcon } from './Icons'
import InfoHint from './InfoHint'
import SkeletonText from './SkeletonText'

function DnsLookupSection({ dns }) {
  const {
    domainInput,
    updateDomainInput,
    providerId,
    setProviderId,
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
    if (!ok && !domainInput.trim()) {
      inputRef.current?.focus()
    }
  }

  const canCopyAll =
    Boolean(result?.records?.length) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  async function handleCopyAllRecords() {
    if (!canCopyAll) return
    const formatted = result.records
      .map((rec) =>
        [
          rec.type,
          rec.value,
          `TTL=${formatTtl(rec.ttl)}`,
          rec.priority !== null ? `Priority=${rec.priority}` : null,
        ]
          .filter(Boolean)
          .join(' | '),
      )
      .join('\n')

    try {
      await navigator.clipboard.writeText(formatted)
      setCopiedAll(true)
    } catch {
      setCopiedAll(false)
    }
  }

  const describedBy = validationError
    ? 'dns-domain-hint dns-domain-error'
    : 'dns-domain-hint'

  return (
    <div className="view-stack">
      <section className="panel-card" aria-labelledby="dns-lookup-heading">
        <div className="panel-card-header">
          <div>
            <h2 id="dns-lookup-heading" className="panel-heading">
              DNS Lookup Workspace
            </h2>
            <p className="panel-card-caption">
              Query public DNS-over-HTTPS resolvers for A, AAAA, MX, NS, TXT, and CNAME records
            </p>
          </div>
          <span className="status-pill" data-tone="neutral">
            DNS-over-HTTPS
          </span>
        </div>

        <search>
          <form
            className="workspace-form"
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby="dns-lookup-heading"
          >
            <div className="dns-controls-grid">
              <div className="form-field">
                <label htmlFor="dns-domain-input" className="form-label">
                  Domain Name
                </label>
                <input
                  ref={inputRef}
                  id="dns-domain-input"
                  name="domain"
                  type="text"
                  className="text-input mono"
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
              </div>

              <div className="form-field">
                <label htmlFor="dns-provider-select" className="form-label">
                  DNS Resolver Provider
                </label>
                <select
                  id="dns-provider-select"
                  className="select-input"
                  value={providerId}
                  onChange={(e) => setProviderId(e.target.value)}
                  disabled={isLoading}
                >
                  {DNS_PROVIDER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-submit-slot">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading || !isOnline}
                  aria-busy={isLoading && activeType === 'ALL'}
                >
                  {isLoading && activeType === 'ALL' ? (
                    <RefreshIcon size={15} className="icon-spin" />
                  ) : (
                    <GlobeIcon size={15} />
                  )}
                  <span>
                    {isLoading && activeType === 'ALL' ? 'Looking up…' : 'Lookup All'}
                  </span>
                </button>
              </div>
            </div>

            <p id="dns-domain-hint" className="form-hint">
              Enter a public domain without protocol prefixes, then run Lookup All or select a single record type.
            </p>

            {validationError ? (
              <p id="dns-domain-error" className="form-error" role="alert">
                {validationError}
              </p>
            ) : null}

            <div
              className="segmented-row"
              role="group"
              aria-label="Individual DNS record type lookups"
            >
              {DNS_RECORD_TYPES.map((type) => {
                const isTypeBusy = isLoading && activeType === type
                return (
                  <button
                    key={type}
                    type="button"
                    className={`btn btn-sm mono ${
                      result?.requestedType === type ? 'btn-active-outline' : ''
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
      </section>

      {apiError && !isLoading ? (
        <div className="alert-strip" data-tone="err" role="alert">
          <div className="alert-strip-content">
            <AlertIcon size={17} />
            <div>
              <p className="alert-strip-title">DNS lookup error</p>
              <p className="alert-strip-text">{apiError}</p>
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

      <section className="panel-card panel-card-flush" aria-labelledby="dns-results-heading">
        <div className="panel-section-bar">
          <div className="dns-results-meta">
            <h3 id="dns-results-heading" className="panel-card-title">
              {result ? (
                <span className="mono">{result.domain}</span>
              ) : (
                'DNS Record Results'
              )}
            </h3>
            {result ? (
              <>
                <span
                  className="status-pill mono"
                  data-tone={result.statusText === 'NXDOMAIN' ? 'warn' : 'ok'}
                >
                  {result.statusText}
                </span>
                {typeof result.responseTimeMs === 'number' ? (
                  <span className="status-pill mono" data-tone="neutral">
                    {result.responseTimeMs} ms
                  </span>
                ) : null}
                <span
                  className="status-pill"
                  data-tone={result.dnssecValidated ? 'ok' : 'neutral'}
                >
                  {result.dnssecValidated ? 'DNSSEC Validated (AD)' : 'DNSSEC Unverified'}
                </span>
                <InfoHint
                  label="DNSSEC Validation"
                  text="Indicates whether the queried DoH resolver set the Authenticated Data (AD=1) bit."
                />
              </>
            ) : null}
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

        {isLoading ? (
          <div className="panel-padded-state" role="status" aria-live="polite">
            <p className="form-hint">
              Querying {activeType === 'ALL' ? 'all DNS record types' : `${activeType} records`} for{' '}
              <span className="mono">{domainInput}</span>…
            </p>
            <div className="skeleton-stack">
              <SkeletonText width="100%" height="2.25rem" />
              <SkeletonText width="100%" height="2.25rem" />
              <SkeletonText width="82%" height="2.25rem" />
            </div>
          </div>
        ) : result ? (
          result.records.length === 0 ? (
            <div className="empty-state-box">
              <p className="empty-state-title">
                {result.statusText === 'NXDOMAIN'
                  ? `Domain "${result.domain}" was not found (NXDOMAIN)`
                  : `No ${result.requestedType === 'ALL' ? 'supported' : result.requestedType} records found`}
              </p>
              <p className="empty-state-body">
                {result.statusText === 'NXDOMAIN'
                  ? 'Verify the hostname spelling or confirm the domain is publicly registered.'
                  : `The resolver returned 0 ${result.requestedType} records for ${result.domain}.`}
              </p>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="dns-table-caption"
              className="table-scroll"
            >
              <table className="data-table">
                <caption id="dns-table-caption" className="visually-hidden">
                  DNS records for {result.domain}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Record Type</th>
                    <th scope="col">Value</th>
                    <th scope="col">TTL</th>
                    <th scope="col">Priority</th>
                    <th scope="col">Status</th>
                    <th scope="col">Copy</th>
                  </tr>
                </thead>
                <tbody>
                  {result.records.map((record) => (
                    <tr key={record.id}>
                      <th scope="row">
                        <span className="status-pill mono" data-tone="info">
                          {record.type}
                        </span>
                      </th>
                      <td className="mono cell-wrap">{record.value}</td>
                      <td className="mono">{formatTtl(record.ttl)}</td>
                      <td className="mono">
                        {record.priority !== null ? record.priority : '—'}
                      </td>
                      <td>
                        <span className="status-pill mono" data-tone="ok">
                          {result.statusText}
                        </span>
                      </td>
                      <td>
                        <CopyButton
                          value={record.value}
                          label={`${record.type} record value`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="empty-state-box">
            <p className="empty-state-title">No DNS query executed yet</p>
            <p className="empty-state-body">
              Enter a public domain above and click <strong>Lookup All</strong> or choose a specific record type.
            </p>
          </div>
        )}

        <div className="panel-footnote">
          <p className="note-disclaimer">
            Note: Browser-based DoH lookups query public recursive resolvers
            {result?.provider ? ` (${result.provider})` : ''} and reflect public cached records.
            Internal split-horizon zones and AXFR zone transfers are not accessible from a browser client.
          </p>
        </div>
      </section>
    </div>
  )
}

export default DnsLookupSection
