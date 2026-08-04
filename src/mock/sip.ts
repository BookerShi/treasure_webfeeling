import { reseed, rnd, rint, rf, pick, genIp, timeAxis, trafficWave } from './utils'

const UAS = ['Yealink SIP-T46G', 'Grandstream GXP2170', 'Cisco CP-8845', 'Polycom VVX450', 'SipDroid/6.4', 'MicroSIP/3.20', 'friendly-scanner']
const REASONS = ['200 OK (正常挂机)', '486 Busy Here', '603 Decline', '480 Temporarily Unavailable', '408 Request Timeout', '403 Forbidden', '401 Unauthorized']

export function mockSipStats(minutes: number) {
  reseed(minutes * 43 + 7)
  const k = Math.max(1, minutes / 60)
  const total = Math.round(4521 * k * rf(0.85, 1.15, 2))
  const success = Math.round(total * rf(0.88, 0.96, 3))
  return {
    total,
    success,
    rate: +((success / total) * 100).toFixed(1),
    avgDuration: rint(60, 320),
    registers: Math.round(1200 * k),
    abnormal: rint(60, 300)
  }
}

export function mockSipTrend(minutes: number) {
  reseed(minutes * 47 + 11)
  const step = minutes <= 60 ? 1 : minutes <= 360 ? 5 : minutes <= 1440 ? 15 : 60
  const axis = timeAxis(minutes, step)
  const len = axis.length
  return {
    axis,
    series: [
      { name: 'success', data: trafficWave(len, 60 * step, 0.5) },
      { name: 'failed', data: trafficWave(len, 5 * step, 0.9) },
      { name: 'no_answer', data: trafficWave(len, 9 * step, 0.8) }
    ]
  }
}

export function mockSipMethodDist(minutes: number) {
  reseed(minutes * 53 + 13)
  return [
    { name: 'INVITE', value: rint(3800, 4600) },
    { name: 'REGISTER', value: rint(1100, 1500) },
    { name: 'BYE', value: rint(3500, 4300) },
    { name: 'OPTIONS', value: rint(200, 600) }
  ]
}

export function mockSipDurationDist(minutes: number) {
  reseed(minutes * 59 + 17)
  const bins = ['0s', '1-30s', '30-60s', '1-5min', '5-10min', '>10min']
  const weights = [0.18, 0.26, 0.16, 0.28, 0.08, 0.04]
  return { bins, values: weights.map(w => Math.round(rint(3000, 5000) * w)) }
}

export function mockTopNumbers(minutes: number, limit: number, kind: 'caller' | 'callee') {
  reseed(minutes * 61 + (kind === 'caller' ? 19 : 23) + limit)
  return Array.from({ length: limit }, (_, i) => ({
    number: rnd() > 0.6 ? String(rint(1000, 8999)) : `0${rint(10, 99)}${rint(60000000, 89999999)}`,
    count: Math.round(900 * Math.pow(0.8, i) * rf(0.6, 1.4, 2))
  }))
}

export function mockSipReasonDist(minutes: number) {
  reseed(minutes * 67 + 29)
  return REASONS.map(r => ({ reason: r, count: rint(30, 2600) })).sort((a, b) => b.count - a.count)
}

export function mockSipCalls(page: number, size: number, method = '', status = '') {
  reseed(5000 + page * 3 + method.length + status.length)
  const methods = method ? [method] : ['INVITE', 'INVITE', 'INVITE', 'REGISTER', 'BYE', 'OPTIONS']
  const statuses = status ? [status] : ['success', 'success', 'success', 'failed', 'no_answer', 'ongoing']
  const list = Array.from({ length: size }, () => {
    const st = pick(statuses)
    return {
      time: new Date(Date.now() - rint(0, 7200) * 1000).toLocaleString('zh-CN', { hour12: false }),
      callId: `${Math.random().toString(16).slice(2, 10)}@${genIp(true)}`,
      from: String(rint(1000, 8999)),
      to: rnd() > 0.5 ? String(rint(1000, 8999)) : `0${rint(10, 99)}${rint(60000000, 89999999)}`,
      fromIp: genIp(true),
      toIp: genIp(true),
      method: pick(methods),
      status: st,
      setupTime: rf(0.2, 6, 2),
      duration: st === 'success' ? rint(5, 1800) : 0,
      ua: pick(UAS)
    }
  }).sort((a, b) => b.time.localeCompare(a.time))
  return { total: 4521, list }
}

export function mockSipAnomalies() {
  reseed(6001)
  return [
    { level: 'high', type: '短时高频呼叫', desc: '主叫 3862 在 1 分钟内发起 23 次 INVITE，疑似扫描/暴破', time: '10 分钟前', ip: genIp(true) },
    { level: 'high', type: '注册失败风暴', desc: '网段 10.34.0.0/16 的 REGISTER 5 分钟失败率 92%', time: '26 分钟前', ip: genIp(true) },
    { level: 'medium', type: '未知 UA', desc: `检测到 UA "friendly-scanner"，不在白名单内`, time: '1 小时前', ip: genIp(false) },
    { level: 'medium', type: '异常长通话', desc: '通话 8f3a2c@10.12.3.9 已持续 3.2 小时', time: '2 小时前', ip: genIp(true) },
    { level: 'low', type: '短时高频呼叫', desc: '主叫 7712 在 1 分钟内发起 11 次 INVITE', time: '3 小时前', ip: genIp(true) }
  ]
}

export function mockSipCallDetail(callId: string) {
  reseed(callId.length * 83 + 31)
  return {
    callId,
    from: String(rint(1000, 8999)),
    to: `025${rint(80000000, 89999999)}`,
    fromIp: genIp(true),
    toIp: genIp(true),
    status: 'success',
    duration: rint(60, 900),
    setupTime: rf(0.5, 3, 2),
    ua: pick(UAS),
    rtpIp: genIp(true),
    codec: pick(['G.711A', 'G.711U', 'G.729', 'Opus']),
    signaling: [
      { time: '14:02:11.032', msg: 'INVITE', dir: 'caller → server', code: '' },
      { time: '14:02:11.108', msg: '100 Trying', dir: 'server → caller', code: '100' },
      { time: '14:02:12.441', msg: '180 Ringing', dir: 'server → caller', code: '180' },
      { time: '14:02:14.987', msg: '200 OK', dir: 'server → caller', code: '200' },
      { time: '14:02:15.012', msg: 'ACK', dir: 'caller → server', code: '' },
      { time: '14:09:43.556', msg: 'BYE', dir: 'caller → server', code: '' },
      { time: '14:09:43.601', msg: '200 OK (BYE)', dir: 'server → caller', code: '200' }
    ]
  }
}
