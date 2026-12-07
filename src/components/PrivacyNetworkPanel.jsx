import {
  BROWSER_ACCESS_BOUNDARIES,
  TESTED_PRIVACY_CAPABILITIES,
  WEB_REQUEST_EXPOSURES,
} from '../utils/privacyInfo'
import {
  AlertIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  MapPinIcon,
  RefreshIcon,
  ServerIcon,
  ShieldIcon,
} from './Icons'
import SkeletonText from './SkeletonText'

function formatNetworkRegion(networkInfo) {
  if (!networkInfo) return null
  const parts = [
    networkInfo.city,
    networkInfo.region,
    networkInfo.country,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : null
}

function buildPublicNetworkCards(networkInfo, isOnline) {
  const region = formatNetworkRegion(networkInfo)

  return [
    {
      id: 'privacy-public-ip',
      label: 'Public IP Address',
      value: !isOnline ? 'Offline' : networkInfo?.ip || 'Unavailable',
      badge: networkInfo?.ipVersion && networkInfo.ipVersion !== 'Unknown'
        ? networkInfo.ipVersion
        : 'WAN IP',
      tone: !isOnline ? 'err' : networkInfo?.ip ? 'info' : 'neutral',
      icon: <GlobeIcon size={15} />,
      mono: true,
      explanation:
        'Visible to any server you connect to directly so network responses can be routed back to your device.',
    },
    {
      id: 'privacy-org-isp',
      label: 'Network Organization / ISP',
      value: !isOnline ? 'Offline' : networkInfo?.isp || 'Unavailable',
      badge: networkInfo?.source || 'HTTPS Lookup',
      tone: networkInfo?.isp ? 'neutral' : 'warn',
      icon: <ServerIcon size={15} />,
      mono: false,
      explanation:
        'Publicly registered organization or Internet Service Provider operating the detected IP range.',
    },
    {
      id: 'privacy-asn',
      label: 'Autonomous System (ASN)',
      value: !isOnline ? 'Offline' : networkInfo?.asn || 'Unavailable',
      badge: networkInfo?.asn ? 'BGP Route' : 'Unavailable',
      tone: networkInfo?.asn ? 'info' : 'neutral',
      icon: <ShieldIcon size={15} />,
      mono: true,
      explanation:
        'Global routing identifier linking your public IP prefix to its upstream carrier or hosting network.',
    },
    {
      id: 'privacy-approx-region',
      label: 'Approximate Network Location',
      value: !isOnline ? 'Offline' : region || 'Unavailable',
      badge: networkInfo?.countryCode || 'IP Geo',
      tone: region ? 'neutral' : 'warn',
      icon: <MapPinIcon size={15} />,
      mono: false,
      explanation:
        'Coarse geographic area inferred from public IP registry databases — not exact device or GPS location.',
    },
  ]
}

function DnsResolverCard({ resolver }) {
  const dnssecLabel =
    resolver.dnssecValidated === null
      ? 'Not checked'
      : resolver.dnssecValidated
        ? 'Validated (AD=1)'
        : 'Not set (AD=0)'

  return (
    <article className="privacy-subcard">
      <div className="privacy-subcard-header">
        <div className="device-label">
          <ServerIcon size={15} />
          <span>{resolver.provider}</span>
        </div>
        <span className="card-badge" data-tone={resolver.tone}>
          {resolver.status}
        </span>
      </div>

      <dl className="privacy-kv-list">
        <div className="privacy-kv-row">
          <dt>Protocol</dt>
          <dd className="mono">{resolver.protocol}</dd>
        </div>
        <div className="privacy-kv-row">
          <dt>Response Time</dt>
          <dd className="mono">
            {typeof resolver.latencyMs === 'number'
              ? `${resolver.latencyMs} ms`
              : 'Unavailable'}
          </dd>
        </div>
        <div className="privacy-kv-row">
          <dt>DNSSEC Flag</dt>
          <dd className="mono">{dnssecLabel}</dd>
        </div>
        <div className="privacy-kv-row">
          <dt>Test Query ({resolver.testedDomain} A)</dt>
          <dd className="mono">
            {resolver.resolvedSample || resolver.error || resolver.statusText}
          </dd>
        </div>
      </dl>
    </article>
  )
}

function BoundaryColumn({ title, badgeText, badgeTone, items, itemTone }) {
  return (
    <div className="privacy-boundary-card">
      <div className="privacy-subcard-header">
        <h4 className="privacy-boundary-title">{title}</h4>
        <span className="card-badge" data-tone={badgeTone}>
          {badgeText}
        </span>
      </div>
      <ul className="privacy-boundary-list">
        {items.map((item) => (
          <li key={item.id} className="privacy-boundary-item">
            <div className="privacy-boundary-item-head">
              <strong>{item.label}</strong>
              <span className="card-badge" data-tone={itemTone}>
                {item.badge}
              </span>
            </div>
            <p className="privacy-explanation">{item.detail}</p>
          </li>
        ))}
      </ul>
    </div>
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

  const publicNetworkCards = buildPublicNetworkCards(networkInfo, isOnline)
  const resolvers = dnsProbe?.resolvers ?? []

  return (
    <section className="section-block" aria-labelledby="privacy-panel-heading">
      <div className="section-header">
        <h2 id="privacy-panel-heading" className="section-title">
          Privacy &amp; Network Information
        </h2>
        <span className="section-note">
          Tested HTTPS/DoH telemetry &amp; browser access limits
        </span>
      </div>

      <div className="privacy-panel">
        <div className="privacy-scope-banner">
          <div className="privacy-scope-copy">
            <div className="privacy-scope-title-row">
              <LockIcon size={16} />
              <p className="privacy-scope-heading">
                Informational Privacy &amp; Exposure Summary
              </p>
              <span className="card-badge" data-tone="info">
                Informational Scope
              </span>
            </div>
            <p className="privacy-scope-text">
              Shows live network details visible to external servers, supported
              DNS-over-HTTPS (DoH) resolver checks, and browser security context.
              NetCheck does not perform a full security audit, inspect OS network
              settings, or detect every DNS or VPN leak.
            </p>
          </div>

          <button
            type="button"
            className="btn"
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

        {/* 1. Public IP & Organization */}
        <div className="privacy-subsection">
          <div className="privacy-subsection-header">
            <h3 className="privacy-subsection-title">
              Detected Public IP &amp; Network Organization
            </h3>
            <span className="card-badge" data-tone="info">
              Tested via HTTPS
            </span>
          </div>

          <div className="privacy-card-grid">
            {publicNetworkCards.map((card) => (
              <article key={card.id} className="privacy-subcard">
                <div className="privacy-subcard-header">
                  <div className="device-label">
                    {card.icon}
                    <span>{card.label}</span>
                  </div>
                  <span className="card-badge" data-tone={card.tone}>
                    {card.badge}
                  </span>
                </div>

                <div className={`privacy-card-value ${card.mono ? 'mono' : ''}`.trim()}>
                  {isNetworkLoading ? (
                    <SkeletonText width="72%" height="1.25rem" />
                  ) : (
                    card.value
                  )}
                </div>

                <p className="privacy-explanation">{card.explanation}</p>
              </article>
            ))}
          </div>
        </div>

        {/* 2. Supported DNS Resolver Test */}
        <div className="privacy-subsection">
          <div className="privacy-subsection-header">
            <h3 className="privacy-subsection-title">
              DNS Resolver Availability (Supported DoH Test)
            </h3>
            <span
              className="card-badge"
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

          <p className="privacy-subsection-note">
            Probes public DNS-over-HTTPS resolvers directly from your browser
            using <code className="mono">example.com</code> (A record). This tests
            encrypted DoH reachability and DNSSEC <code className="mono">AD</code>{' '}
            flags — it does <strong>not</strong> identify your operating system or
            ISP default DNS resolver.
            {dnsProbe?.testedAt ? ` Last checked at ${dnsProbe.testedAt}.` : ''}
          </p>

          {isTestingDns && resolvers.length === 0 ? (
            <div className="privacy-two-col-grid">
              {[0, 1].map((idx) => (
                <div key={idx} className="privacy-subcard">
                  <SkeletonText width="58%" height="1rem" />
                  <SkeletonText width="90%" height="1rem" />
                  <SkeletonText width="74%" height="1rem" />
                </div>
              ))}
            </div>
          ) : dnsError && resolvers.length === 0 ? (
            <div className="error-banner" role="alert">
              <div className="error-banner-content">
                <span className="error-banner-icon">
                  <AlertIcon size={18} />
                </span>
                <div>
                  <p className="error-banner-title">
                    DNS resolver check unavailable
                  </p>
                  <p className="error-banner-message">{dnsError}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="privacy-two-col-grid">
              {resolvers.map((resolver) => (
                <DnsResolverCard key={resolver.id} resolver={resolver} />
              ))}
            </div>
          )}
        </div>

        {/* 3. Browser Security & Privacy Indicators */}
        <div className="privacy-subsection">
          <div className="privacy-subsection-header">
            <h3 className="privacy-subsection-title">
              Browser Security &amp; Privacy Signals
            </h3>
            <span className="card-badge" data-tone="info">
              Live Browser API
            </span>
          </div>

          <div className="privacy-card-grid">
            {browserPrivacy.indicators.map((indicator) => (
              <article key={indicator.id} className="privacy-subcard">
                <div className="privacy-subcard-header">
                  <div className="device-label">
                    <LockIcon size={14} />
                    <span>{indicator.label}</span>
                  </div>
                  <span className="card-badge" data-tone={indicator.tone}>
                    {indicator.badge}
                  </span>
                </div>

                <p className="privacy-card-value mono">{indicator.value}</p>
                <p className="privacy-explanation">{indicator.explanation}</p>
              </article>
            ))}
          </div>
        </div>

        {/* 4. What Normal Web Requests Expose */}
        <div className="privacy-subsection">
          <div className="privacy-subsection-header">
            <h3 className="privacy-subsection-title">
              What Any Normal Web Request Publicly Exposes
            </h3>
            <span className="card-badge" data-tone="neutral">
              <EyeIcon size={12} />
              <span>Standard Web Traffic</span>
            </span>
          </div>

          <div className="privacy-two-col-grid">
            {WEB_REQUEST_EXPOSURES.map((item) => (
              <article key={item.id} className="privacy-subcard">
                <div className="privacy-subcard-header">
                  <span className="privacy-exposure-title">{item.title}</span>
                  <span className="card-badge" data-tone="warn">
                    {item.exposure}
                  </span>
                </div>
                <p className="privacy-explanation">{item.description}</p>
              </article>
            ))}
          </div>
        </div>

        {/* 5. Tested vs Cannot Be Accessed */}
        <div className="privacy-subsection">
          <div className="privacy-subsection-header">
            <h3 className="privacy-subsection-title">
              Diagnostic Coverage: Tested Data vs. Browser Restrictions
            </h3>
            <span className="card-badge" data-tone="neutral">
              Transparency
            </span>
          </div>

          <div className="privacy-two-col-grid">
            <BoundaryColumn
              title="Actually Tested by NetCheck"
              badgeText="Observable"
              badgeTone="ok"
              items={TESTED_PRIVACY_CAPABILITIES}
              itemTone="info"
            />
            <BoundaryColumn
              title="Cannot Be Accessed by the Browser"
              badgeText="Sandboxed / Unavailable"
              badgeTone="warn"
              items={BROWSER_ACCESS_BOUNDARIES}
              itemTone="neutral"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default PrivacyNetworkPanel
