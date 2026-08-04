// API 层：当前为 mock 实现（模拟网络延迟）。
// 接入真实后端时，仅需把此处实现替换为 axios 请求，组件无需改动。
import * as dm from '@/mock/dashboard'
import * as fm from '@/mock/flow'
import * as wm from '@/mock/firewall'
import * as vm from '@/mock/device'
import * as sm from '@/mock/sip'

function delay<T>(factory: () => T, ms = 260): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(factory()), ms + Math.random() * 240))
}

export const api = {
  // ---- Dashboard ----
  dashboardStats: (minutes: number) => delay(() => dm.mockDashboardStats(minutes)),
  topIps: (minutes: number, limit: number, kind: 'src' | 'dst') => delay(() => dm.mockTopIps(minutes, limit, kind)),
  conversations: (minutes: number, limit: number) => delay(() => dm.mockConversations(minutes, limit)),
  protocolDist: (minutes: number) => delay(() => dm.mockProtocolDist(minutes)),
  trafficTrend: (minutes: number) => delay(() => dm.mockTrafficTrend(minutes)),
  portDist: (minutes: number, limit: number) => delay(() => dm.mockPortDist(minutes, limit)),
  firewallActions: (minutes: number) => delay(() => dm.mockFirewallActions(minutes)),
  deviceStatus: () => delay(() => dm.mockDeviceStatus()),
  sipStatus: (minutes: number) => delay(() => dm.mockSipStatus(minutes)),
  sessionsByIp: (ip: string) => delay(() => dm.mockSessionsByIp(ip)),

  // ---- Flow ----
  flowDetail: (t: fm.FiveTuple) => delay(() => fm.mockFlowDetail(t)),
  flowTimeseries: (t: fm.FiveTuple) => delay(() => fm.mockFlowTimeseries(t)),
  flowPacketSize: (t: fm.FiveTuple) => delay(() => fm.mockPacketSizeDist(t)),
  flowIat: (t: fm.FiveTuple) => delay(() => fm.mockIatSeries(t)),
  flowTcpFlags: (t: fm.FiveTuple) => delay(() => fm.mockTcpFlags(t)),
  flowInteraction: (t: fm.FiveTuple) => delay(() => fm.mockInteractionStats(t)),
  flowAppInfo: (t: fm.FiveTuple) => delay(() => fm.mockAppInfo(t)),
  flowRelated: (t: fm.FiveTuple) => delay(() => fm.mockRelatedLogs(t)),
  flowSearch: (kw: string) => delay(() => fm.mockFlowSearch(kw), 150),

  // ---- Firewall ----
  fwStats: (minutes: number) => delay(() => wm.mockFirewallStats(minutes)),
  fwActionTrend: (minutes: number) => delay(() => wm.mockActionTrend(minutes)),
  fwTopRules: (minutes: number, limit: number) => delay(() => wm.mockTopRules(minutes, limit)),
  fwBlockedIps: (minutes: number, limit: number, kind: 'src' | 'dst') => delay(() => wm.mockBlockedIps(minutes, limit, kind)),
  fwBlockedPorts: (minutes: number, limit: number) => delay(() => wm.mockBlockedPorts(minutes, limit)),
  fwDeviceDist: (minutes: number) => delay(() => wm.mockFwDeviceDist(minutes)),
  fwRules: (page: number, size: number, kw: string) => delay(() => wm.mockFirewallRules(page, size, kw)),
  fwLogs: (page: number, size: number, action: string) => delay(() => wm.mockFirewallLogs(page, size, action)),

  // ---- Devices ----
  devStats: () => delay(() => vm.mockDeviceStats()),
  devTypeDist: () => delay(() => vm.mockDeviceTypeDist()),
  devTopTraffic: (limit: number) => delay(() => vm.mockTopTrafficDevices(limit)),
  devList: (page: number, size: number, type: string, status: string, kw: string) =>
    delay(() => vm.mockDeviceList(page, size, type, status, kw)),
  devDetail: (id: number) => delay(() => vm.mockDeviceDetail(id)),

  // ---- SIP ----
  sipStats: (minutes: number) => delay(() => sm.mockSipStats(minutes)),
  sipTrend: (minutes: number) => delay(() => sm.mockSipTrend(minutes)),
  sipMethodDist: (minutes: number) => delay(() => sm.mockSipMethodDist(minutes)),
  sipDurationDist: (minutes: number) => delay(() => sm.mockSipDurationDist(minutes)),
  sipTopNumbers: (minutes: number, limit: number, kind: 'caller' | 'callee') =>
    delay(() => sm.mockTopNumbers(minutes, limit, kind)),
  sipReasonDist: (minutes: number) => delay(() => sm.mockSipReasonDist(minutes)),
  sipCalls: (page: number, size: number, method: string, status: string) =>
    delay(() => sm.mockSipCalls(page, size, method, status)),
  sipAnomalies: () => delay(() => sm.mockSipAnomalies()),
  sipCallDetail: (callId: string) => delay(() => sm.mockSipCallDetail(callId))
}
