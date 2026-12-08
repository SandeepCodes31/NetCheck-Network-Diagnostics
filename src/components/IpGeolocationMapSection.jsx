import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import CopyButton from './CopyButton'
import { RefreshIcon } from './Icons'
import InfoHint from './InfoHint'
import SkeletonText from './SkeletonText'

function formatCoordinate(value, positiveDir, negativeDir) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'Unavailable'
  }
  const dir = value >= 0 ? positiveDir : negativeDir
  return `${Math.abs(value).toFixed(4)}° ${dir} (${value.toFixed(4)})`
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function LeafletLocationMap({ latitude, longitude, label, ip }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerGroupRef = useRef(null)

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        layerGroupRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!containerRef.current) return undefined

    let resizeTimer = null
    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: 11,
        scrollWheelZoom: false,
      })

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map)

      layerGroupRef.current = L.layerGroup().addTo(map)
      mapRef.current = map

      resizeTimer = setTimeout(() => {
        map.invalidateSize()
      }, 100)
    }

    const map = mapRef.current
    const layerGroup = layerGroupRef.current
    if (!map || !layerGroup) return undefined

    layerGroup.clearLayers()
    map.setView([latitude, longitude], 11)

    L.circle([latitude, longitude], {
      radius: 15000,
      color: '#3b82f6',
      fillColor: '#3b82f6',
      fillOpacity: 0.12,
      weight: 1.5,
    }).addTo(layerGroup)

    const markerIcon = L.divIcon({
      className: 'geo-leaflet-marker-wrap',
      html: '<span class="geo-leaflet-pin" aria-hidden="true"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })

    const popupHtml = `
      <div class="geo-popup">
        <strong>${escapeHtml(label)}</strong><br/>
        <span>${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span><br/>
        <small>Approximate IP location${ip ? ` (${escapeHtml(ip)})` : ''}</small>
      </div>
    `

    L.marker([latitude, longitude], { icon: markerIcon })
      .bindPopup(popupHtml)
      .addTo(layerGroup)

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer)
    }
  }, [latitude, longitude, label, ip])

  return (
    <div
      ref={containerRef}
      className="geo-map-canvas"
      role="region"
      aria-label={`Interactive OpenStreetMap showing approximate IP location near ${label}`}
    />
  )
}

function IpGeolocationMapSection({
  networkInfo,
  isLoading,
  isOnline,
  error,
  onRefresh,
}) {
  const hasCoordinates =
    typeof networkInfo?.latitude === 'number' &&
    Number.isFinite(networkInfo.latitude) &&
    typeof networkInfo?.longitude === 'number' &&
    Number.isFinite(networkInfo.longitude)

  const locationLabel =
    [networkInfo?.city, networkInfo?.region, networkInfo?.country]
      .filter(Boolean)
      .join(', ') || 'Approximate IP Location'

  const cityRegion =
    [networkInfo?.city, networkInfo?.region].filter(Boolean).join(', ') ||
    'Unavailable'

  const ipv4Value =
    networkInfo?.ipVersion === 'IPv4' && networkInfo?.ip
      ? networkInfo.ip
      : !isOnline
        ? 'Offline'
        : 'Not detected (IPv6 active or unavailable)'

  const ipv6Value =
    networkInfo?.ipVersion === 'IPv6' && networkInfo?.ip
      ? networkInfo.ip
      : !isOnline
        ? 'Offline'
        : 'Unavailable (single-stack IP lookup)'

  const rows = [
    {
      id: 'geo-ipv4',
      label: 'Public IPv4',
      value: ipv4Value,
      mono: networkInfo?.ipVersion === 'IPv4',
      copyValue: networkInfo?.ipVersion === 'IPv4' ? networkInfo?.ip : null,
    },
    {
      id: 'geo-ipv6',
      label: 'Public IPv6',
      value: ipv6Value,
      mono: networkInfo?.ipVersion === 'IPv6',
      copyValue: networkInfo?.ipVersion === 'IPv6' ? networkInfo?.ip : null,
    },
    {
      id: 'geo-isp',
      label: 'ISP / Organization',
      value: networkInfo?.isp || (!isOnline ? 'Offline' : 'Unavailable'),
      mono: false,
    },
    {
      id: 'geo-asn',
      label: 'Autonomous System (ASN)',
      value: networkInfo?.asn || (!isOnline ? 'Offline' : 'Unavailable'),
      mono: true,
    },
    {
      id: 'geo-city-region',
      label: 'Approximate City & Region',
      value: cityRegion,
      mono: false,
    },
    {
      id: 'geo-country',
      label: 'Country',
      value: networkInfo?.country
        ? networkInfo.countryCode
          ? `${networkInfo.country} (${networkInfo.countryCode})`
          : networkInfo.country
        : 'Unavailable',
      mono: false,
    },
    {
      id: 'geo-postal',
      label: 'Postal Code',
      value: networkInfo?.postal || 'Unavailable',
      mono: true,
    },
    {
      id: 'geo-tz',
      label: 'IP Timezone',
      value: networkInfo?.timezone || 'Unavailable',
      mono: true,
    },
    {
      id: 'geo-coords',
      label: 'Latitude & Longitude',
      value: hasCoordinates
        ? `${formatCoordinate(networkInfo.latitude, 'N', 'S')} · ${formatCoordinate(networkInfo.longitude, 'E', 'W')}`
        : 'Unavailable',
      mono: true,
    },
    {
      id: 'geo-provider',
      label: 'IP Information Provider',
      value: networkInfo?.source || 'Unavailable',
      mono: true,
    },
  ]

  const hasPartialMissing =
    hasCoordinates && (!networkInfo?.city || !networkInfo?.postal)

  return (
    <div className="view-stack">
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="toolbar-copy">
            <div className="toolbar-title-line">
              <h2 id="geo-map-heading" className="panel-heading">
                {isLoading && !networkInfo ? 'Resolving IP Geolocation…' : locationLabel}
              </h2>
              <InfoHint
                label="IP Geolocation Accuracy"
                text="Derived from public BGP/ISP geolocation registries. Accuracy is regional/city-level and reflects VPNs or ISP gateways."
              />
            </div>
            <p className="panel-subtitle">
              {hasCoordinates
                ? `Detected Public IP: ${networkInfo.ip} · 15 km approximate routing radius`
                : 'IP registration metadata and approximate coordinates'}
            </p>
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRefresh}
              disabled={isLoading || !isOnline}
              aria-busy={isLoading}
            >
              <RefreshIcon size={15} className={isLoading ? 'icon-spin' : ''} />
              <span>{isLoading ? 'Refreshing…' : 'Refresh Location'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="geo-split-layout">
        <section className="panel-card panel-card-flush" aria-labelledby="geo-details-heading">
          <div className="panel-section-bar">
            <h3 id="geo-details-heading" className="panel-card-title">
              IP &amp; Network Registration Details
            </h3>
            <span className="status-pill mono" data-tone="neutral">
              {networkInfo?.ipVersion || 'Unknown'}
            </span>
          </div>

          <div tabIndex={0} role="region" aria-labelledby="geo-details-heading" className="table-scroll">
            <table className="data-table data-table-kv">
              <caption className="visually-hidden">IP and network registration details</caption>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.label}</th>
                    <td>
                      <div className="table-cell-inline">
                        <span className={row.mono ? 'mono' : ''}>
                          {isLoading && !networkInfo ? (
                            <SkeletonText width="11rem" height="1rem" />
                          ) : (
                            row.value
                          )}
                        </span>
                        {row.copyValue && !(isLoading && !networkInfo) ? (
                          <CopyButton value={row.copyValue} label={row.label} />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel-card" aria-labelledby="geo-map-frame-heading">
          <div className="panel-card-header">
            <h3 id="geo-map-frame-heading" className="panel-card-title">
              Approximate Location Map
            </h3>
            <span className="status-pill" data-tone="neutral">
              OpenStreetMap
            </span>
          </div>

          <div className="geo-map-frame">
            {isLoading && !hasCoordinates ? (
              <div className="geo-map-placeholder" role="status">
                <p className="empty-state-title">Loading geolocation map…</p>
                <SkeletonText width="55%" height="1rem" />
              </div>
            ) : hasCoordinates ? (
              <LeafletLocationMap
                latitude={networkInfo.latitude}
                longitude={networkInfo.longitude}
                label={locationLabel}
                ip={networkInfo.ip}
              />
            ) : (
              <div className="geo-map-placeholder">
                <p className="empty-state-title">Map coordinates unavailable</p>
                <p className="empty-state-body">
                  {!isOnline
                    ? 'You appear to be offline. Reconnect and click Refresh Location.'
                    : error
                      ? `${error} Approximate map coordinates could not be loaded.`
                      : 'The active IP provider did not return latitude and longitude coordinates.'}
                </p>
              </div>
            )}
          </div>

          {hasPartialMissing ? (
            <p className="note-warn">
              Some location fields (city or postal code) were omitted by the IP provider for this address.
            </p>
          ) : null}

          <p className="note-disclaimer">
            Disclaimer: IP geolocation is an <strong>approximate</strong> estimate based on ISP routing
            databases and does <strong>not</strong> represent exact physical or device GPS coordinates.
          </p>
        </section>
      </div>
    </div>
  )
}

export default IpGeolocationMapSection
