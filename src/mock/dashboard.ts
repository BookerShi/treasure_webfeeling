import { reseed, rnd, rint, rf, pick, genIp, timeAxis, trafficWave, APP_PROTOCOLS, COMMON_PORTS } from './utils'

export interface TopIpItem { ip: string; direction: string; packets: number; bytes: number }
export interface ConvItem { src: string; dst: string; protocol: string; bytes: number; packets: number }

export function mockDashboardStats(minutes: number) {
  reseed(minutes * 7 + 11)
  const k = Math.max(1, minutes / 60)
  return {
    activeIps: { value: Math.round(2841 * Math.sqrt(k)), trend: +rf(-6, 9) },
    totalBytes: { value: Math.round(1.28e12 * k * rf(0.8, 1.2, 2)), trend: +rf(-8, 12) },
    sessions: { value: Math.round(184392 * k * rf(0.7, 1.3, 2)), trend: +rf(-10, 15) },
    fwBlocked: { value: Math.round(1293 * k * rf(0.6, 1.6, 2)), trend: +rf(-15, 30) },
    abnormalDevices: { value: rint(1, 4), trend: 0 },
    sipCalls: { value: Math.round(4521 * k * rf(0.8, 1.2, 2)), trend: +rf(-5, 8), successRate: +rf(93, 98.5, 1) }
  }
}

export function mockTopIps(minutes: number, limit: number, kind: 'src' | 'dst'): TopIpItem[] {
  reseed(minutes * 13 + (kind === 'src' ? 3 : 5) + limit)
  const out: TopIpItem[] = []
  const base = 9e9 * (minutes / 60)
  for (let i = 0; i < limit; i++) {
    const decay = Math.pow(0.82, i) * rf(0.7, 1.3, 2)
    out.push({
      ip: genIp(),
      direction: pick(['inbound', 'outbound', 'internal']),
      packets: Math.round(base * decay / 1400),
      bytes: Math.round(base * decay)
    })
  }
  return out
}

export function mockConversations(minutes: number, limit: number): ConvItem[] {
  reseed(minutes * 17 + 23 + limit)
  const out: ConvItem[] = []
  const base = 7e9 * (minutes / 60)
  for (let i = 0; i < limit; i++) {
    const decay = Math.pow(0.85, i) * rf(0.6, 1.4, 2)
    out.push({
      src: genIp(rnd() > 0.25),
      dst: genIp(rnd() > 0.6),
      protocol: pick(['TCP', 'TCP', 'TCP', 'UDP', 'ICMP', 'OTHER']),
      bytes: Math.round(base * decay),
      packets: Math.round(base * decay / 1200)
    })
  }
  return out
}

export function mockProtocolDist(minutes: number) {
  reseed(minutes * 3 + 31)
  return [
    { name: 'HTTPS/TLS', value: rint(3200, 4200) },
    { name: 'HTTP', value: rint(1800, 2600) },
    { name: 'DNS', value: rint(1400, 2000) },
    { name: 'SSH', value: rint(300, 600) },
    { name: 'SIP', value: rint(400, 800) },
    { name: 'MySQL', value: rint(200, 450) },
    { name: '其他', value: rint(500, 900) }
  ]
}

export function mockTrafficTrend(minutes: number) {
  reseed(minutes * 5 + 41)
  const step = minutes <= 60 ? 1 : minutes <= 360 ? 5 : minutes <= 1440 ? 15 : 60
  const axis = timeAxis(minutes, step)
  const len = axis.length
  const mk = (base: number) => trafficWave(len, base * step, 0.5).map(v => Math.round(v * 1024))
  return {
    axis,
    series: [
      { name: '入站 inbound', key: 'inbound', data: mk(4.2e5) },
      { name: '出站 outbound', key: 'outbound', data: mk(3.1e5) },
      { name: '内部 internal', key: 'internal', data: mk(2.4e5) }
    ]
  }
}

export function mockPortDist(minutes: number, limit: number) {
  reseed(minutes * 7 + 53 + limit)
  const ports = [...COMMON_PORTS].slice(0, limit)
  return ports
    .map(p => ({ port: p, count: rint(200, 9000) }))
    .sort((a, b) => b.count - a.count)
}

export function mockFirewallActions(minutes: number) {
  reseed(minutes * 11 + 61)
  return [
    { name: 'allow', value: rint(8000, 12000) },
    { name: 'deny', value: rint(700, 1400) },
    { name: 'drop', value: rint(400, 900) },
    { name: 'reject', value: rint(120, 380) }
  ]
}

export function mockDeviceStatus() {
  reseed(99)
  return [
    { name: 'online', value: 46 },
    { name: 'warning', value: 3 },
    { name: 'offline', value: 2 }
  ]
}

export function mockSipStatus(minutes: number) {
  reseed(minutes * 13 + 71)
  return [
    { name: 'success', value: rint(3600, 4300) },
    { name: 'failed', value: rint(120, 300) },
    { name: 'no_answer', value: rint(200, 420) },
    { name: 'ongoing', value: rint(20, 80) }
  ]
}

/** 某 IP 的会话列表（钻取弹窗用） */
export function mockSessionsByIp(ip: string) {
  reseed(ip.split('.').reduce((a, b) => a + +b, 0) + 7)
  const rows = []
  const n = rint(8, 15)
  for (let i = 0; i < n; i++) {
    const isSrc = rnd() > 0.5
    rows.push({
      srcIp: isSrc ? ip : genIp(),
      dstIp: isSrc ? genIp() : ip,
      srcPort: rint(1024, 65000),
      dstPort: pick(COMMON_PORTS),
      protocol: pick([6, 6, 6, 17, 1]),
      appProtocol: pick(APP_PROTOCOLS),
      packets: rint(100, 900000),
      bytes: rint(5e4, 8e8),
      duration: rf(0.5, 3600),
      direction: pick(['inbound', 'outbound', 'internal'])
    })
  }
  return rows.sort((a, b) => b.bytes - a.bytes)
}
