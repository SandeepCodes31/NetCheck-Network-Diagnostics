import { useRef } from 'react'
import { GlobeIcon, RefreshIcon, TrashIcon } from './Icons'
import InfoHint from './InfoHint'

function WebsiteCheckerSection({ checker }) {
  const {
    urlInput,
    updateUrlInput,
    validationError,
    entries,
    isOnline,
    submitUrl,
    recheckUrl,
    removeEntry,
    clearEntries,
  } = checker

  const inputRef = useRef(null)

  async function handleSubmit(event) {
    event.preventDefault()
    const ok = await submitUrl()
    if (!ok) {
      inputRef.current?.focus()
    }
  }

  const describedBy = validationError
    ? 'website-url-hint website-url-error'
    : 'website-url-hint'

  return (
    <div className="view-stack">
      <section className="panel-card" aria-labelledby="website-checker-heading">
        <div className="panel-card-header">
          <div>
            <h2 id="website-checker-heading" className="panel-heading">
              Website Connectivity Checker
            </h2>
            <p className="panel-card-caption">
              Validate HTTP/HTTPS reachability and response timing across multiple URLs
            </p>
          </div>
          <span className="status-pill" data-tone="neutral">
            {entries.length} URL{entries.length === 1 ? '' : 's'} checked
          </span>
        </div>

        <search>
          <form
            className="workspace-form"
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby="website-checker-heading"
          >
            <div className="form-field">
              <label htmlFor="website-url-input" className="form-label">
                Website URL
              </label>
              <div className="input-action-row">
                <input
                  ref={inputRef}
                  id="website-url-input"
                  name="websiteUrl"
                  type="url"
                  className="text-input mono"
                  value={urlInput}
                  onChange={(e) => updateUrlInput(e.target.value)}
                  placeholder="e.g., https://api.github.com or example.com"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="go"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={describedBy}
                />

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!isOnline}
                >
                  <GlobeIcon size={15} />
                  <span>Check Website</span>
                </button>

                {entries.length > 0 ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={clearEntries}
                  >
                    <TrashIcon size={15} />
                    <span>Clear List</span>
                  </button>
                ) : null}
              </div>

              <p id="website-url-hint" className="form-hint">
                Enter an HTTP or HTTPS URL to check server reachability and round-trip latency from your browser.
              </p>

              {validationError ? (
                <p id="website-url-error" className="form-error" role="alert">
                  {validationError}
                </p>
              ) : null}
            </div>
          </form>
        </search>
      </section>

      <section className="panel-card panel-card-flush" aria-labelledby="website-results-heading">
        <div className="panel-section-bar">
          <div className="th-with-hint">
            <h3 id="website-results-heading" className="panel-card-title">
              Endpoint Check Results
            </h3>
            <InfoHint
              label="CORS Restrictions"
              text="When target servers do not return Access-Control-Allow-Origin headers, browsers hide HTTP status codes while confirming server reachability via no-cors."
            />
          </div>
          <span className="panel-card-caption">
            Distinguishes readable HTTP status, CORS restrictions, timeouts, and failures
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="empty-state-box">
            <p className="empty-state-title">No websites checked yet</p>
            <p className="empty-state-body">
              Enter a URL above (for example <span className="mono">https://api.github.com</span> or{' '}
              <span className="mono">example.com</span>) to test response status and latency.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="website-table-caption"
            className="table-scroll"
          >
            <table className="data-table">
              <caption id="website-table-caption" className="visually-hidden">
                Website connectivity check results
              </caption>
              <thead>
                <tr>
                  <th scope="col">Website URL</th>
                  <th scope="col">Result</th>
                  <th scope="col">HTTP Status</th>
                  <th scope="col">Response Time</th>
                  <th scope="col">Last Checked</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.url}>
                    <th scope="row" className="cell-wrap">
                      <div className="url-cell-stack">
                        <span className="mono">{entry.url}</span>
                        <span className="row-subnote">{entry.note}</span>
                      </div>
                    </th>
                    <td>
                      <span className="status-pill" data-tone={entry.tone}>
                        <span
                          className="status-dot-inline"
                          data-tone={entry.tone}
                          aria-hidden="true"
                        />
                        <span>{entry.resultLabel}</span>
                      </span>
                    </td>
                    <td className="mono">{entry.statusLabel}</td>
                    <td className="mono">
                      {typeof entry.responseTimeMs === 'number'
                        ? `${entry.responseTimeMs} ms`
                        : '—'}
                    </td>
                    <td className="mono">{entry.checkedAt}</td>
                    <td>
                      <div className="table-row-actions">
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => recheckUrl(entry.url)}
                          disabled={entry.isChecking || !isOnline}
                          aria-label={`Recheck ${entry.url}`}
                        >
                          <RefreshIcon
                            size={13}
                            className={entry.isChecking ? 'icon-spin' : ''}
                          />
                          <span>{entry.isChecking ? 'Checking' : 'Recheck'}</span>
                        </button>
                        <button
                          type="button"
                          className="copy-btn btn-subtle-danger"
                          onClick={() => removeEntry(entry.url)}
                          disabled={entry.isChecking}
                          aria-label={`Remove ${entry.url}`}
                        >
                          <TrashIcon size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="panel-footnote">
          <p className="note-disclaimer">
            Note: Browser checks distinguish CORS-readable responses from CORS-restricted servers
            (opaque responses confirm the server answered even when HTTP status codes are hidden).
            A failed fetch can be caused by CORS preflights, privacy blockers, or firewalls and does not prove a site is globally offline.
          </p>
        </div>
      </section>
    </div>
  )
}

export default WebsiteCheckerSection
