import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { ClockIcon, GlobeIcon, MapPinIcon, RefreshIcon } from './Icons'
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
      color: '#38bdf8',
      fillColor: '#38bdf8',
      fillOpacity: 0.14,
      weight: 1.5,
    }).addTo(layerGroup)

    const markerIcon = L.divIcon({
      className: 'geo-leaflet-marker-wrap',
      html: '<span class="geo-leaflet-pin" aria-hidden="true"></span>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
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

  const fields = [
    {
      id: 'geo-city',
      label: 'City',
      value: networkInfo?.city || 'Unavailable',
      icon: <MapPinIcon size={15} />,
      mono: false,
    },
    {
      id: 'geo-region',
      label: 'Region',
      value: networkInfo?.region || 'Unavailable',
      icon: <MapPinIcon size={15} />,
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
      icon: <GlobeIcon size={15} />,
      mono: false,
    },
    {
      id: 'geo-postal',
      label: 'Postal Code',
      value: networkInfo?.postal || 'Unavailable',
      icon: <MapPinIcon size={15} />,
      mono: true,
    },
    {
      id: 'geo-lat',
      label: 'Latitude',
      value: formatCoordinate(networkInfo?.latitude, 'N', 'S'),
      icon: <GlobeIcon size={15} />,
      mono: true,
    },
    {
      id: 'geo-lon',
      label: 'Longitude',
      value: formatCoordinate(networkInfo?.longitude, 'E', 'W'),
      icon: <GlobeIcon size={15} />,
      mono: true,
    },
    {
      id: 'geo-tz',
      label: 'IP Timezone',
      value: networkInfo?.timezone || 'Unavailable',
      icon: <ClockIcon size={15} />,
      mono: true,
    },
  ]

  const hasPartialMissing =
    hasCoordinates && (!networkInfo?.city || !networkInfo?.postal)

  return (
    <section className="section-block" aria-labelledby="geo-map-heading">
      <div className="section-header">
        <h2 id="geo-map-heading" className="section-title">
          IP Geolocation Map
        </h2>
        <span className="section-note">
          {networkInfo?.source
            ? `Coordinates via ${networkInfo.source} • OpenStreetMap`
            : 'Approximate IP-based coordinates'}
        </span>
      </div>

      <div className="geo-panel">
        <div className="geo-toolbar">
          <div className="geo-toolbar-copy">
            <p className="geo-location-title">
              {isLoading && !networkInfo ? 'Resolving IP geolocation…' : locationLabel}
            </p>
            <p className="geo-location-sub">
              {hasCoordinates
                ? `Detected Public IP: ${networkInfo.ip} • 15 km approximate radius`
                : 'Coordinates unavailable from current IP lookup'}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={onRefresh}
            disabled={isLoading || !isOnline}
            aria-busy={isLoading}
          >
            <RefreshIcon size={16} className={isLoading ? 'spin-icon' : ''} />
            <span>{isLoading ? 'Refreshing…' : 'Refresh Location'}</span>
          </button>
        </div>

        <div className="geo-layout">
          <div className="geo-map-frame">
            {isLoading && !hasCoordinates ? (
              <div className="geo-map-placeholder" role="status">
                <p className="history-empty-title">Loading geolocation map…</p>
                <SkeletonText width="60%" height="1rem" />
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
                <p className="history-empty-title">
                  Map coordinates unavailable
                </p>
                <p className="history-empty-body">
                  {!isOnline
                    ? 'You appear to be offline. Reconnect and click Refresh Location.'
                    : error
                      ? `${error} Approximate map coordinates could not be loaded.`
                      : 'The active IP provider did not return latitude and longitude coordinates.'}
                </p>
              </div>
            )}
          </div>

          <dl className="geo-details-grid">
            {fields.map((field) => (
              <div key={field.id} className="device-item">
                <dt className="device-label">
                  {field.icon}
                  <span>{field.label}</span>
                </dt>
                <dd className={`device-value ${field.mono ? 'mono' : ''}`.trim()}>
                  {isLoading && !networkInfo ? (
                    <SkeletonText width="70%" height="1.125rem" />
                  ) : (
                    field.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {hasPartialMissing ? (
          <p className="geo-partial-note">
            Note: Some location details (such as city or postal code) were not
            provided by the IP geolocation database for this address.
          </p>
        ) : null}

        <p className="speedtest-disclaimer">
          Disclaimer: IP geolocation is an <strong>approximate</strong> estimate
          based on ISP routing databases and does <strong>not</strong> represent
          your exact physical or GPS location. Mobile carrier gateways, corporate
          proxies, and VPNs commonly resolve to distant cities.
        </p>
      </div>
    </section>
  )
}

export default IpGeolocationMapSection
