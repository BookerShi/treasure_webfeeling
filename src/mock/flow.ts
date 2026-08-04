import { reseed, rnd, rint, rf, pick, genIp, COMMON_PORTS, APP_PROTOCOLS } from './utils'

export interface FiveTuple {
  srcIp: string; dstIp: string; srcPort: number; dstPort: number; protocol: number
}

function seedFromTuple(t: FiveTuple): number {
  return (
    t.srcIp.split('.').reduce((a, b) => a + +b, 0) * 3 +
    t.dstIp.split('.').reduce((a, b) => a + +b, 0) * 7 +
    t.srcPort + t.dstPort + t.protocol * 13
  )
}

const PROTO_NAME: Record<number, string> = { 6: 'TCP', 17: 'UDP', 1: 'ICMP' }

export function mockFlowDetail(t: FiveTuple) {
  reseed(seedFromTuple(t))
  const appProtocol = pick(APP_PROTOCOLS)
  const totalPackets = rint(20000, 2400000)
  const avgSize = rint(180, 1380)
  const upRatio = rf(0.25, 0.8, 2)
  const now = Date.now()
  const firstSeen = new Date(now - rint(10, 300) * 60000)
  return {
    tuple: { ...t, protocolName: PROTO_NAME[t.protocol] ?? String(t.protocol) },
    appProtocol,
    direction: pick(['inbound', 'outbound', 'internal']),
    duration: rint(30, 7200),
    totalPackets,
    totalBytes: totalPackets * avgSize,
    upPackets: Math.round(totalPackets * upRatio),
    downPackets: Math.round(totalPackets * (1 - upRatio)),
    firstSeen: firstSeen.toLocaleString('zh-CN', { hour12: false }),
    lastSeen: new Date(now).toLocaleString('zh-CN', { hour12: false }),
    suspicious: rnd() > 0.6
  }
}

export function mockFlowTimeseries(t: FiveTuple) {
  reseed(seedFromTuple(t) + 1)
  const points = 120
  const axis: string[] = []
  const up: number[] = []
  const down: number[] = []
  const now = Date.now()
  for (let i = points; i >= 0; i--) {
    const d = new Date(now - i * 30000)
    axis.push(`${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`)
    const burst = rnd() > 0.9 ? 5 : 1
    up.push(Math.round(rint(2, 900) * 1024 * burst))
    down.push(Math.round(rint(2, 1400) * 1024 * (rnd() > 0.92 ? 6 : 1)))
  }
  return { axis, up, down }
}

export function mockPacketSizeDist(t: FiveTuple) {
  reseed(seedFromTuple(t) + 2)
  const bins = ['0-64', '64-128', '128-256', '256-512', '512-1024', '1024-1514', '>1514']
  const weights = [0.32, 0.14, 0.1, 0.08, 0.12, 0.22, 0.02]
  return {
    bins,
    up: weights.map(w => Math.round(rint(4000, 300000) * w)),
    down: weights.map(w => Math.round(rint(4000, 300000) * w))
  }
}

export function mockIatSeries(t: FiveTuple) {
  reseed(seedFromTuple(t) + 3)
  // 演示两种形态：随机 IAT（正常）叠加一段固定 IAT（心跳特征）
  const n = 300
  const data: [number, number][] = []
  for (let i = 0; i < n; i++) {
    let v: number
    if (i > 100 && i < 160) {
      v = 1000 + rf(-3, 3) // 固定 ~1000ms：心跳特征
    } else {
      v = Math.exp(rf(-2, 6, 2)) // 对数随机
    }
    data.push([i, +v.toFixed(2)])
  }
  return data
}

export function mockTcpFlags(t: FiveTuple) {
  reseed(seedFromTuple(t) + 4)
  const dist = [
    { name: 'ACK', value: rint(30000, 120000) },
    { name: 'PSH', value: rint(20000, 80000) },
    { name: 'SYN', value: rint(2, 12) },
    { name: 'FIN', value: rint(2, 10) },
    { name: 'RST', value: rint(0, 6) },
    { name: 'URG', value: rint(0, 2) }
  ]
  const timelineAxis: string[] = []
  const timeline: number[][] = []
  const flags = ['SYN', 'ACK', 'PSH', 'FIN', 'RST']
  const now = Date.now()
  for (let i = 60; i >= 0; i--) {
    const d = new Date(now - i * 60000)
    timelineAxis.push(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
    timeline.push(flags.map((f, fi) => {
      if (f === 'SYN' || f === 'FIN') return i === 60 ? 2 : (i === 0 ? 2 : 0)
      return rint(50, 4000)
    }))
  }
  return { dist, timelineAxis, flags, timeline }
}

export function mockInteractionStats(t: FiveTuple) {
  reseed(seedFromTuple(t) + 5)
  const upPkts = rint(10000, 900000)
  const downPkts = rint(8000, 1200000)
  const upBytes = upPkts * rint(120, 900)
  const downBytes = downPkts * rint(300, 1400)
  return {
    upPkts, downPkts, pktRatio: +(upPkts / downPkts).toFixed(3),
    upBytes, downBytes, byteRatio: +(upBytes / downBytes).toFixed(3),
    avgUpSize: Math.round(upBytes / upPkts),
    avgDownSize: Math.round(downBytes / downPkts),
    maxPkt: 1514, minPkt: 54, medianPkt: rint(180, 900),
    oneWayAlert: upPkts / downPkts < 0.1 || downPkts / upPkts < 0.1
  }
}

export function mockAppInfo(t: FiveTuple) {
  reseed(seedFromTuple(t) + 6)
  const proto = pick(['HTTP', 'TLS', 'DNS', 'SSH', 'SIP'])
  const map: Record<string, { proto: string; fields: { label: string; value: string }[] }> = {
    HTTP: { proto, fields: [
      { label: 'Method', value: 'GET / POST' },
      { label: 'URI', value: '/api/v1/query, /static/app.js' },
      { label: 'Host', value: 'data.internal.example.com' },
      { label: 'User-Agent', value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    ]},
    TLS: { proto, fields: [
      { label: 'SNI', value: 'cdn.example-cdn.net' },
      { label: '版本', value: 'TLS 1.3' },
      { label: '密码套件', value: 'TLS_AES_256_GCM_SHA384' },
      { label: '证书 CN', value: '*.example-cdn.net' }
    ]},
    DNS: { proto, fields: [
      { label: '查询域名', value: 'update.suspicious-host.xyz' },
      { label: '查询类型', value: 'A / AAAA' },
      { label: '响应码', value: 'NOERROR (0)' }
    ]},
    SSH: { proto, fields: [
      { label: '版本', value: 'SSH-2.0-OpenSSH_8.9p1' },
      { label: '密钥交换', value: 'curve25519-sha256' }
    ]},
    SIP: { proto, fields: [
      { label: 'Method', value: 'INVITE' },
      { label: 'Call-ID', value: 'a84b4c76e6@10.12.3.45' },
      { label: '主叫 → 被叫', value: '1001 → 02588881234' }
    ]}
  }
  return map[proto]
}

export function mockRelatedLogs(t: FiveTuple) {
  reseed(seedFromTuple(t) + 8)
  const fw = []
  const n = rint(0, 4)
  for (let i = 0; i < n; i++) {
    fw.push({
      time: new Date(Date.now() - rint(1, 120) * 60000).toLocaleString('zh-CN', { hour12: false }),
      action: pick(['deny', 'drop', 'allow']),
      rule: pick(['FW-IN-1024 阻断非常用端口', 'FW-GEO-007 境外IP访问控制', 'FW-IPS-2330 SQL注入特征']),
      device: pick(['FW-CORE-01', 'FW-DMZ-02'])
    })
  }
  return {
    firewall: fw,
    sip: rnd() > 0.6 ? [{ callId: 'a84b4c76e6@10.12.3.45', from: '1001', to: '02588881234', status: 'success' }] : [],
    devices: rnd() > 0.5 ? [{ name: 'CORE-SW-01', status: 'warning', desc: 'CPU 利用率 87%' }] : []
  }
}

/** 供搜索框联想的一组示例链路 */
export function mockFlowSearch(keyword: string) {
  reseed(keyword.length * 97 + 13)
  const rows: FiveTuple[] = []
  for (let i = 0; i < 6; i++) {
    rows.push({
      srcIp: genIp(), dstIp: genIp(rnd() > 0.5),
      srcPort: rint(1024, 65000), dstPort: pick(COMMON_PORTS),
      protocol: pick([6, 6, 17])
    })
  }
  return rows
}
