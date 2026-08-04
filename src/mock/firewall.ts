import { reseed, rnd, rint, rf, pick, genIp, timeAxis, trafficWave, COMMON_PORTS } from './utils'

const RULES = [
  ['FW-IN-1024', '阻断非常用端口入站'],
  ['FW-GEO-007', '境外 IP 访问控制'],
  ['FW-IPS-2330', 'SQL 注入特征拦截'],
  ['FW-BOT-0112', '僵尸网络 C2 黑名单'],
  ['FW-SCN-045', '端口扫描行为阻断'],
  ['FW-VPN-201', 'VPN 接入白名单'],
  ['FW-DMZ-101', 'DMZ 区东西向隔离'],
  ['FW-DEF-000', '默认拒绝策略'],
  ['FW-WEB-443', 'Web 服务放行'],
  ['FW-DNS-053', 'DNS 出口限制'],
  ['FW-IPS-8821', '永恒之蓝特征拦截'],
  ['FW-RAT-660', '远控木马回连阻断']
] as const

export function mockFirewallStats(minutes: number) {
  reseed(minutes * 19 + 3)
  const k = Math.max(1, minutes / 60)
  const blocked = Math.round(1293 * k * rf(0.8, 1.3, 2))
  const allowed = Math.round(9800 * k * rf(0.85, 1.15, 2))
  return {
    totalRules: RULES.length + rint(20, 60),
    blocked,
    allowed,
    blockRate: +((blocked / (blocked + allowed)) * 100).toFixed(1),
    activeRules: rint(8, RULES.length),
    blockedSrcIps: rint(80, 420)
  }
}

export function mockActionTrend(minutes: number) {
  reseed(minutes * 23 + 9)
  const step = minutes <= 60 ? 1 : minutes <= 360 ? 5 : minutes <= 1440 ? 15 : 60
  const axis = timeAxis(minutes, step)
  const len = axis.length
  return {
    axis,
    series: [
      { name: 'allow', data: trafficWave(len, 160 * step, 0.4) },
      { name: 'deny', data: trafficWave(len, 22 * step, 0.7) },
      { name: 'drop', data: trafficWave(len, 12 * step, 0.8) },
      { name: 'reject', data: trafficWave(len, 4 * step, 1.0) }
    ]
  }
}

export function mockTopRules(minutes: number, limit: number) {
  reseed(minutes * 29 + 17)
  return RULES.slice(0, Math.min(limit, RULES.length))
    .map(([id, name]) => ({
      ruleId: id, ruleName: name,
      hits: rint(200, 8600),
      blocks: rint(50, 5200),
      bytes: rint(1e7, 9e9)
    }))
    .sort((a, b) => b.hits - a.hits)
}

export function mockBlockedIps(minutes: number, limit: number, kind: 'src' | 'dst') {
  reseed(minutes * 31 + (kind === 'src' ? 21 : 27) + limit)
  return Array.from({ length: limit }, (_, i) => ({
    ip: genIp(kind === 'src' ? rnd() > 0.5 : rnd() > 0.3),
    count: Math.round(4000 * Math.pow(0.8, i) * rf(0.6, 1.4, 2))
  }))
}

export function mockBlockedPorts(minutes: number, limit: number) {
  reseed(minutes * 37 + 33)
  return COMMON_PORTS.slice(0, limit)
    .map(p => ({ port: p, count: rint(100, 4200) }))
    .sort((a, b) => b.count - a.count)
}

export function mockFwDeviceDist(minutes: number) {
  reseed(minutes * 41 + 39)
  return [
    { name: 'FW-CORE-01', value: rint(3000, 6000) },
    { name: 'FW-DMZ-02', value: rint(1500, 3500) },
    { name: 'FW-BRANCH-03', value: rint(400, 1200) },
    { name: 'FW-VPN-04', value: rint(300, 900) }
  ]
}

export function mockFirewallRules(page: number, size: number, keyword = '') {
  reseed(77 + page)
  const all = RULES.map(([id, name], i) => ({
    ruleId: id,
    ruleName: name,
    hits: rint(500, 20000),
    allows: rint(200, 15000),
    blocks: rint(50, 9000),
    lastHit: new Date(Date.now() - rint(1, 600) * 60000).toLocaleString('zh-CN', { hour12: false })
  })).sort((a, b) => b.hits - a.hits)
  const filtered = keyword
    ? all.filter(r => r.ruleId.toLowerCase().includes(keyword.toLowerCase()) || r.ruleName.includes(keyword))
    : all
  return {
    total: filtered.length,
    list: filtered.slice((page - 1) * size, page * size)
  }
}

export function mockFirewallLogs(page: number, size: number, action = 'all') {
  reseed(101 + page * 7 + action.length)
  const actions = action === 'all' ? ['allow', 'deny', 'drop', 'reject'] : [action]
  const rules = RULES.map(r => r[1])
  const devices = ['FW-CORE-01', 'FW-DMZ-02', 'FW-BRANCH-03']
  const list = Array.from({ length: size }, () => ({
    time: new Date(Date.now() - rint(0, 3600) * 1000).toLocaleString('zh-CN', { hour12: false }),
    action: pick(actions),
    srcIp: genIp(), srcPort: rint(1024, 65000),
    dstIp: genIp(), dstPort: pick(COMMON_PORTS),
    protocol: pick(['TCP', 'UDP', 'ICMP']),
    rule: pick(rules),
    device: pick(devices),
    iface: `eth${rint(0, 3)} → eth${rint(0, 3)}`
  })).sort((a, b) => b.time.localeCompare(a.time))
  return { total: 12847, list }
}
