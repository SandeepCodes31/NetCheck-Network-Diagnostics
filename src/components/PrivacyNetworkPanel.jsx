import {
  BROWSER_ACCESS_BOUNDARIES,
  TESTED_PRIVACY_CAPABILITIES,
  WEB_REQUEST_EXPOSURES,
} from '../utils/privacyInfo'
import CopyButton from './CopyButton'
import { AlertIcon, LockIcon, RefreshIcon } from './Icons'
import InfoHint from './InfoHint'
import SkeletonText from './SkeletonText'

const SECURITY_SIGNAL_IDS = new Set([
  'https-transport',
  'secure-context',
  'web-crypto',
])

function formatNetworkRegion(networkInfo) {
  if (!networkInfo) return null
  const parts = [
    networkInfo.city,
    networkInfo.region,
    networkInfo.country,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : null
}

function IndicatorTable({ id, title, badgeText, items }) {
  return (
    <section className="panel-card panel-card-flush" aria-labelledby={id}>
      <div className="panel-section-bar">
        <h3 id={id} className="panel-card-title">
          {title}
        </h3>
        <span className="status-pill" data-tone="neutral">
          {badgeText}
        </span>
      </div>

      <div tabIndex={0} role="region" aria-labelledby={id} className="table-scroll">
        <table className="data-table">
          <caption className="visually-hidden">{title}</caption>
          <thead>
            <tr>
              <th scope="col">Signal</th>
              <th scope="col">Value</th>
              <th scope="col">Status</th>
              <th scope="col">Explanation</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.label}</th>
                <td className="mono">{item.value}</td>
                <td>
                  <span className="status-pill" data-tone={item.tone}>
                    {item.badge}
                  </span>
                </td>
                <td>
                  <details className="inline-disclosure">
                    <summary>What this means</summary>
                    <p className="disclosure-copy">{item.explanation}</p>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function PrivacyNetworkPanel({
  networkInfo,
  isNetworkLoading,
  isOnline,
  privacy,
}) {
  const {
    browserPrivacy,
    dnsProbe,
    isTestingDns,
    dnsError,
    runResolverCheck,
  } = privacy

  const region = formatNetworkRegion(networkInfo)
  const resolvers = dnsProbe?.resolvers ?? []

  const securitySignals = browserPrivacy.indicators.filter((item) =>
    SECURITY_SIGNAL_IDS.has(item.id),
  )
  const privacyPreferences = browserPrivacy.indicators.filter(
    (item) => !SECURITY_SIGNAL_IDS.has(item.id),
  )

  const publicNetworkRows = [
    {
      label: 'Public IP Address',
      value: !isOnline ? 'Offline' : networkInfo?.ip || 'Unavailable',
      source: 'Tested via HTTPS',
      mono: true,
      copyValue: isOnline ? networkInfo?.ip : null,
      note: 'Exposed directly to any destination server to route responses back to you.',
    },
    {
      label: 'IP Protocol Version',
      value: !isOnline ? 'Offline' : networkInfo?.ipVersion || 'Unavailable',
      source: 'Tested via HTTPS',
      mono: true,
      note: 'Indicates whether your outbound request resolved over IPv4 or IPv6.',
    },
    {
      label: 'Network Organization / ISP',
      value: !isOnline ? 'Offline' : networkInfo?.isp || 'Unavailable',
      source: networkInfo?.source || 'Tested via HTTPS',
      mono: false,
      note: 'Publicly registered ISP or Autonomous System operator for this address block.',
    },
    {
      label: 'Autonomous System (ASN)',
      value: !isOnline ? 'Offline' : networkInfo?.asn || 'Unavailable',
      source: 'Tested via HTTPS',
      mono: true,
      note: 'Global BGP routing number linking your IP block to its network carrier.',
    },
    {
      label: 'Approximate IP Region',
      value: !isOnline ? 'Offline' : region || 'Unavailable',
      source: 'Tested via HTTPS',
      mono: false,
      note: 'Coarse IP allocation region — reflects ISP routing, not device GPS location.',
    },
  ]

  return (
    <div className="view-stack">
      {/* Scope disclaimer banner */}
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="toolbar-copy">
            <div className="toolbar-title-line">
              <LockIcon size={16} />
              <h2 id="privacy-panel-heading" className="panel-heading">
                Privacy &amp; Network Exposure Analysis
              </h2>
              <span className="status-pill" data-tone="info">
                Informational Scope
              </span>
            </div>
            <p className="panel-subtitle">
              Shows live network details visible externally, supported DNS-over-HTTPS (DoH) resolver checks,
              and browser security context. NetCheck does not perform a complete security audit, inspect OS network
              interfaces, or detect every DNS or VPN leak.
            </p>
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={runResolverCheck}
              disabled={isTestingDns}
            >
              <RefreshIcon
                size={15}
                className={isTestingDns ? 'icon-spin' : ''}
              />
              <span>{isTestingDns ? 'Testing…' : 'Re-test DNS & Security'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Group A: Public Network Information */}
      <section className="panel-card panel-card-flush" aria-labelledby="privacy-group-a">
        <div className="panel-section-bar">
          <h3 id="privacy-group-a" className="panel-card-title">
            A. Public Network Information
          </h3>
          <span className="status-pill" data-tone="ok">
            Actually Tested (HTTPS)
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="privacy-group-a" className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Public network information</caption>
            <thead>
              <tr>
                <th scope="col">Attribute</th>
                <th scope="col">Value</th>
                <th scope="col">Method</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
              {publicNetworkRows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>
                    <div className="table-cell-inline">
                      <span className={row.mono ? 'mono' : ''}>
                        {isNetworkLoading ? (
                          <SkeletonText width="9rem" height="1rem" />
                        ) : (
                          row.value
                        )}
                      </span>
                      {row.copyValue && !isNetworkLoading ? (
                        <CopyButton value={row.copyValue} label={row.label} />
                      ) : null}
                    </div>
                  </td>
                  <td className="mono text-muted">{row.source}</td>
                  <td className="text-muted">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Group B: DNS Resolver Checks */}
      <section className="panel-card panel-card-flush" aria-labelledby="privacy-group-b">
        <div className="panel-section-bar">
          <div className="th-with-hint">
            <h3 id="privacy-group-b" className="panel-card-title">
              B. DNS Resolver Checks (Supported DoH Test)
            </h3>
            <InfoHint
              label="DoH Resolver Scope"
              text="Queries cloudflare-dns.com and dns.google for example.com (A record). Tests DoH reachability and DNSSEC AD flags, not your OS or ISP default DNS server IP."
            />
          </div>
          <span
            className="status-pill"
            data-tone={
              isTestingDns
                ? 'info'
                : dnsError
                  ? 'err'
                  : dnsProbe?.reachableCount > 0
                    ? 'ok'
                    : 'warn'
            }
          >
            {isTestingDns
              ? 'Testing DoH…'
              : dnsError
                ? 'Unavailable'
                : `${dnsProbe?.reachableCount ?? 0}/${resolvers.length} Reachable`}
          </span>
        </div>

        {isTestingDns && resolvers.length === 0 ? (
          <div className="panel-padded-state" role="status">
            <SkeletonText width="100%" height="2.25rem" />
            <SkeletonText width="90%" height="2.25rem" />
          </div>
        ) : dnsError && resolvers.length === 0 ? (
          <div className="panel-padded-state">
            <div className="alert-strip" data-tone="err" role="alert">
              <div className="alert-strip-content">
                <AlertIcon size={17} />
                <div>
                  <p className="alert-strip-title">DNS resolver check unavailable</p>
                  <p className="alert-strip-text">{dnsError}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="privacy-group-b" className="table-scroll">
            <table className="data-table">
              <caption className="visually-hidden">Supported DNS-over-HTTPS resolver checks</caption>
              <thead>
                <tr>
                  <th scope="col">Resolver</th>
                  <th scope="col">Status</th>
                  <th scope="col">Protocol</th>
                  <th scope="col">Response Time</th>
                  <th scope="col">DNSSEC (AD)</th>
                  <th scope="col">Sample Result</th>
                </tr>
              </thead>
              <tbody>
                {resolvers.map((resolver) => (
                  <tr key={resolver.id}>
                    <th scope="row">{resolver.provider}</th>
                    <td>
                      <span className="status-pill" data-tone={resolver.tone}>
                        {resolver.status}
                      </span>
                    </td>
                    <td className="mono">{resolver.protocol}</td>
                    <td className="mono">
                      {typeof resolver.latencyMs === 'number'
                        ? `${resolver.latencyMs} ms`
                        : 'Unavailable'}
                    </td>
                    <td className="mono">
                      {resolver.dnssecValidated === null
                        ? 'Not checked'
                        : resolver.dnssecValidated
                          ? 'Validated (AD=1)'
                          : 'Not set (AD=0)'}
                    </td>
                    <td className="mono cell-wrap">
                      {resolver.resolvedSample || resolver.error || resolver.statusText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="panel-footnote">
          <p className="note-disclaimer">
            {dnsProbe?.testedAt ? `Last tested at ${dnsProbe.testedAt}. ` : ''}
            Verifies encrypted DoH resolver reachability from this browser; does{' '}
            <strong>not</strong> identify your operating system or ISP default DNS server.
          </p>
        </div>
      </section>

      {/* Group C & Group D */}
      <div className="two-col-grid">
        <IndicatorTable
          id="privacy-group-c"
          title="C. Browser Security Signals"
          badgeText="Browser API"
          items={securitySignals}
        />
        <IndicatorTable
          id="privacy-group-d"
          title="D. Privacy Preferences"
          badgeText="Browser API"
          items={privacyPreferences}
        />
      </div>

      {/* Group E: Web Request Exposure */}
      <section className="panel-card" aria-labelledby="privacy-group-e">
        <div className="panel-card-header">
          <div>
            <h3 id="privacy-group-e" className="panel-card-title">
              E. Information Exposed Through Normal Web Requests
            </h3>
            <p className="panel-card-caption">
              Metadata transmitted automatically during standard browser HTTP/HTTPS navigation
            </p>
          </div>
          <span className="status-pill" data-tone="neutral">
            Standard HTTP Behavior
          </span>
        </div>

        <div className="disclosure-stack">
          {WEB_REQUEST_EXPOSURES.map((item) => (
            <details key={item.id} className="disclosure-panel" open>
              <summary className="disclosure-summary">
                <span className="disclosure-title">{item.title}</span>
                <span className="status-pill" data-tone="warn">
                  {item.exposure}
                </span>
              </summary>
              <p className="disclosure-body">{item.description}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Group F: Coverage & Browser Limitations */}
      <section className="panel-card panel-card-flush" aria-labelledby="privacy-group-f">
        <div className="panel-section-bar">
          <div>
            <h3 id="privacy-group-f" className="panel-card-title">
              F. Diagnostic Coverage &amp; Browser Limitations
            </h3>
            <p className="panel-card-caption">
              Distinguishes active browser tests from operating system information hidden by the browser sandbox
            </p>
          </div>
          <span className="status-pill" data-tone="neutral">
            Scope Boundaries
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="privacy-group-f" className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Diagnostic coverage and browser limitations</caption>
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">Access Level</th>
                <th scope="col">Explanation</th>
              </tr>
            </thead>
            <tbody>
              {TESTED_PRIVACY_CAPABILITIES.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.label}</th>
                  <td>
                    <span className="status-pill" data-tone="ok">
                      {item.badge}
                    </span>
                  </td>
                  <td className="text-muted">{item.detail}</td>
                </tr>
              ))}
              {BROWSER_ACCESS_BOUNDARIES.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.label}</th>
                  <td>
                    <span className="status-pill" data-tone="warn">
                      {item.badge}
                    </span>
                  </td>
                  <td className="text-muted">{item.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default PrivacyNetworkPanel
