import { useRef } from 'react'
import { GlobeIcon, RefreshIcon, TrashIcon } from './Icons'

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
    <section className="section-block" aria-labelledby="website-checker-heading">
      <div className="section-header">
        <h2 id="website-checker-heading" className="section-title">
          Website Connectivity Checker
        </h2>
        <span className="section-note">
          {entries.length} URL{entries.length === 1 ? '' : 's'} checked
        </span>
      </div>

      <div className="website-panel">
        <search>
          <form
            className="dns-form"
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby="website-checker-heading"
          >
            <div className="dns-field-group">
              <label htmlFor="website-url-input" className="dns-label">
                Website URL
              </label>
              <div className="dns-input-row">
                <input
                  ref={inputRef}
                  id="website-url-input"
                  name="websiteUrl"
                  type="url"
                  className="dns-input mono"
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
                  <GlobeIcon size={16} />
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

              <p id="website-url-hint" className="dns-hint">
                Add one or more URLs to check availability and response time
                individually.
              </p>

              {validationError ? (
                <p id="website-url-error" className="dns-validation-error" role="alert">
                  {validationError}
                </p>
              ) : null}
            </div>
          </form>
        </search>

        {entries.length === 0 ? (
          <div className="history-empty">
            <p className="history-empty-title">No websites checked yet</p>
            <p className="history-empty-body">
              Enter a website URL above (such as{' '}
              <span className="mono">https://api.github.com</span> or{' '}
              <span className="mono">example.com</span>) to test HTTP
              reachability and response time from your browser.
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="website-table-caption"
            className="website-table-wrapper"
          >
            <table className="website-table">
              <caption id="website-table-caption" className="visually-hidden">
                Website connectivity check results
              </caption>
              <thead>
                <tr>
                  <th scope="col">Website URL</th>
                  <th scope="col">Result</th>
                  <th scope="col">HTTP Status</th>
                  <th scope="col">Response Time</th>
                  <th scope="col">Checked</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.url}>
                    <th scope="row" className="website-url-cell">
                      <span className="website-url-text mono">{entry.url}</span>
                      <span className="website-row-note">{entry.note}</span>
                    </th>
                    <td>
                      <span className="website-result-pill">
                        <span
                          className="website-status-dot"
                          data-tone={entry.tone}
                          aria-hidden="true"
                        />
                        <span className="card-badge" data-tone={entry.tone}>
                          {entry.resultLabel}
                        </span>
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
                      <div className="website-row-actions">
                        <button
                          type="button"
                          className="copy-btn"
                          onClick={() => recheckUrl(entry.url)}
                          disabled={entry.isChecking || !isOnline}
                          aria-label={`Recheck ${entry.url}`}
                        >
                          <RefreshIcon
                            size={13}
                            className={entry.isChecking ? 'spin-icon' : ''}
                          />
                          <span>{entry.isChecking ? 'Checking' : 'Recheck'}</span>
                        </button>
                        <button
                          type="button"
                          className="copy-btn history-delete-btn"
                          onClick={() => removeEntry(entry.url)}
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

        <p className="speedtest-disclaimer">
          Note: Browser checks distinguish CORS-readable HTTP responses from
          CORS-restricted servers (opaque responses prove the server answered even
          when status codes are hidden). A failed browser fetch can result from
          CORS, mixed-content blocks, local DNS/firewalls, or privacy extensions
          and does <strong>not</strong> prove a website is globally offline.
        </p>
      </div>
    </section>
  )
}

export default WebsiteCheckerSection
