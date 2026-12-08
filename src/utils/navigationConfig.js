import {
  ActivityIcon,
  FileTextIcon,
  GaugeIcon,
  GlobeIcon,
  HistoryIcon,
  LockIcon,
  MapPinIcon,
  MonitorIcon,
  ServerIcon,
  ShieldIcon,
} from '../components/Icons'

export const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        description: 'Live interface telemetry and summary overview',
        icon: ActivityIcon,
      },
    ],
  },
  {
    id: 'network-tools',
    label: 'NETWORK TOOLS',
    items: [
      {
        id: 'geolocation',
        label: 'IP & Geolocation',
        description: 'Public IP registration, ASN, and approximate map coordinates',
        icon: MapPinIcon,
      },
      {
        id: 'speed-test',
        label: 'Internet Speed Test',
        description: 'Multi-stage HTTP download, upload, latency, and jitter probes',
        icon: GaugeIcon,
      },
      {
        id: 'quality',
        label: 'Network Quality',
        description: 'Weighted 0–100 diagnostic scoring and troubleshooting guidance',
        icon: ShieldIcon,
      },
      {
        id: 'dns',
        label: 'DNS Analyzer',
        description: 'DNS-over-HTTPS record lookup and resolver DNSSEC inspection',
        icon: ServerIcon,
      },
      {
        id: 'website-checker',
        label: 'Website Checker',
        description: 'HTTP endpoint reachability and CORS response verification',
        icon: GlobeIcon,
      },
    ],
  },
  {
    id: 'monitoring',
    label: 'MONITORING',
    items: [
      {
        id: 'live-monitor',
        label: 'Live Network Monitor',
        description: 'Real-time online/offline listeners and session event timeline',
        icon: ActivityIcon,
      },
      {
        id: 'history',
        label: 'Network History',
        description: 'Historical latency and throughput trends stored locally',
        icon: HistoryIcon,
      },
    ],
  },
  {
    id: 'security-privacy',
    label: 'SECURITY & PRIVACY',
    items: [
      {
        id: 'privacy',
        label: 'Privacy & Exposure',
        description: 'DoH resolver reachability, browser security context, and boundaries',
        icon: LockIcon,
      },
      {
        id: 'device',
        label: 'Device Information',
        description: 'Browser engine, OS, timezone, User-Agent, and API support',
        icon: MonitorIcon,
      },
    ],
  },
  {
    id: 'reports',
    label: 'REPORTS',
    items: [
      {
        id: 'reports',
        label: 'Diagnostic Reports',
        description: 'Structured PDF diagnostic report preview and export',
        icon: FileTextIcon,
      },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items)
