import { reseed, rnd, rint, rf, pick, genIp } from './utils'

const TYPES = ['router', 'switch', 'firewall', 'server', 'load_balancer', 'sip_gateway', 'ips'] as const
const VENDORS = ['华为', 'H3C', 'Cisco', '深信服', 'Dell', '浪潮', '中兴']
const LOCATIONS = ['A栋3F-机房01', 'A栋3F-机房02', 'B栋1F-弱电间', '核心机房-R12', '核心机房-R08', '灾备中心']

const TYPE_PREFIX: Record<string, string> = {
  router: 'RT', switch: 'SW', firewall: 'FW', server: 'SRV',
  load_balancer: 'LB', sip_gateway: 'SIPGW', ips: 'IPS'
}

export function mockDeviceStats() {
  reseed(2024)
  return {
    total: 51, online: 46, offline: 2, warning: 3,
    byType: TYPES.map(t => ({ type: t, count: t === 'server' ? 18 : t === 'switch' ? 12 : rint(3, 7) }))
  }
}

export function mockDeviceTypeDist() {
  reseed(2025)
  return TYPES.map(t => ({
    name: t,
    value: t === 'server' ? 18 : t === 'switch' ? 12 : rint(3, 7)
  }))
}

export function mockDeviceList(page: number, size: number, type = '', status = '', keyword = '') {
  reseed(3000 + page)
  const all = Array.from({ length: 51 }, (_, i) => {
    const t = TYPES[i % TYPES.length]
    const st: string = rnd() > 0.9 ? (rnd() > 0.5 ? 'warning' : 'offline') : 'online'
    return {
      id: i + 1,
      name: `${TYPE_PREFIX[t]}-${String(i + 1).padStart(2, '0')}`,
      type: t,
      ip: genIp(true),
      mac: Array.from({ length: 6 }, () => rint(0, 255).toString(16).padStart(2, '0')).join(':'),
      vendor: pick(VENDORS),
      model: pick(['S5735', 'USG6625', 'Nexus 9372', 'R4900 G5', 'CE6857', 'NF5280M6']),
      location: pick(LOCATIONS),
      status: st,
      cpu: st === 'offline' ? 0 : rf(8, st === 'warning' ? 95 : 65),
      memory: st === 'offline' ? 0 : rf(20, st === 'warning' ? 96 : 78),
      bwIn: st === 'offline' ? 0 : rf(10, 880),
      bwOut: st === 'offline' ? 0 : rf(10, 760),
      lastSeen: new Date(Date.now() - (st === 'offline' ? rint(60, 4000) : rint(0, 5)) * 60000)
        .toLocaleString('zh-CN', { hour12: false })
    }
  })
  let filtered = all
  if (type) filtered = filtered.filter(d => d.type === type)
  if (status) filtered = filtered.filter(d => d.status === status)
  if (keyword) filtered = filtered.filter(d => d.name.toLowerCase().includes(keyword.toLowerCase()) || d.ip.includes(keyword))
  return { total: filtered.length, list: filtered.slice((page - 1) * size, page * size) }
}

export function mockTopTrafficDevices(limit: number) {
  reseed(4000 + limit)
  return Array.from({ length: limit }, (_, i) => ({
    name: `${pick(Object.values(TYPE_PREFIX))}-${String(rint(1, 51)).padStart(2, '0')}`,
    bw: Math.round(1800 * Math.pow(0.78, i) * rf(0.7, 1.3, 2))
  }))
}

export function mockDeviceDetail(id: number) {
  reseed(id * 91 + 5)
  const t = pick([...TYPES])
  return {
    id,
    name: `${TYPE_PREFIX[t]}-${String(id).padStart(2, '0')}`,
    type: t,
    ip: genIp(true),
    mac: Array.from({ length: 6 }, () => rint(0, 255).toString(16).padStart(2, '0')).join(':'),
    vendor: pick(VENDORS),
    model: 'USG6625E',
    location: pick(LOCATIONS),
    status: pick(['online', 'online', 'online', 'warning']),
    uptime: rf(200, 8000),
    cpu: rf(15, 88), memory: rf(30, 90),
    timeline: Array.from({ length: 24 }, (_, i) => ({
      time: `${String(i).padStart(2, '0')}:00`,
      status: rnd() > 0.06 ? 'online' : 'warning'
    })),
    resourceAxis: Array.from({ length: 60 }, (_, i) => `${i}m`),
    cpuSeries: Array.from({ length: 60 }, () => rf(20, 85)),
    memSeries: Array.from({ length: 60 }, () => rf(35, 80)),
    bwInSeries: Array.from({ length: 60 }, () => rf(50, 900)),
    bwOutSeries: Array.from({ length: 60 }, () => rf(40, 700)),
    topFlows: Array.from({ length: 5 }, () => ({
      peer: genIp(rnd() > 0.5),
      appProtocol: pick(['TLS', 'HTTP', 'DNS', 'SIP']),
      bytes: rint(1e8, 9e9)
    })),
    fwLogs: Array.from({ length: rint(2, 6) }, () => ({
      time: new Date(Date.now() - rint(1, 600) * 60000).toLocaleString('zh-CN', { hour12: false }),
      action: pick(['deny', 'drop', 'allow']),
      rule: 'FW-IN-1024 阻断非常用端口'
    }))
  }
}
