// Mock 工具：确定性伪随机 + 通用生成器
let _seed = 42

export function reseed(seed = 42) { _seed = seed }

export function rnd(): number {
  _seed = (_seed * 9301 + 49297) % 233280
  return _seed / 233280
}

export function rint(min: number, max: number): number {
  return Math.floor(rnd() * (max - min + 1)) + min
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(rnd() * arr.length)]
}

export function rf(min: number, max: number, digits = 1): number {
  return +(rnd() * (max - min) + min).toFixed(digits)
}

const INTERNAL_SEGMENTS = ['10.12', '10.34', '172.16', '192.168']

export function genIp(internal = rnd() > 0.4): string {
  if (internal) {
    return `${pick(INTERNAL_SEGMENTS)}.${rint(0, 255)}.${rint(1, 254)}`
  }
  return `${rint(11, 223)}.${rint(0, 255)}.${rint(0, 255)}.${rint(1, 254)}`
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e12) return (bytes / 1e12).toFixed(2) + ' TB'
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(2) + ' GB'
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(2) + ' MB'
  if (bytes >= 1e3) return (bytes / 1e3).toFixed(1) + ' KB'
  return bytes + ' B'
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

/** 生成时间点序列（往前推 minutes 分钟，step 分钟粒度） */
export function timeAxis(minutes: number, step = 1): string[] {
  const now = Date.now()
  const points: string[] = []
  for (let t = minutes; t >= 0; t -= step) {
    const d = new Date(now - t * 60000)
    points.push(
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    )
  }
  return points
}

/** 生成带昼夜节律的流量波形 */
export function trafficWave(length: number, base: number, variance: number): number[] {
  const out: number[] = []
  for (let i = 0; i < length; i++) {
    const cyc = Math.sin((i / length) * Math.PI * 4) * 0.3 + 0.7
    const spike = rnd() > 0.94 ? 2.2 : 1
    out.push(Math.round(base * cyc * spike * (1 - variance / 2 + rnd() * variance)))
  }
  return out
}

export const APP_PROTOCOLS = ['HTTP', 'TLS', 'DNS', 'SSH', 'SIP', 'MySQL', 'Redis', 'FTP']
export const COMMON_PORTS = [443, 80, 53, 22, 5060, 3306, 6379, 25, 8080, 1433, 3389, 21, 110, 993, 8443, 9000, 27017, 1521, 5432, 9200]
