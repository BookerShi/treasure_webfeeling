// NetInsight 定制暗色 ECharts 主题 —— 安全运营中心(SOC)风格
import * as echarts from 'echarts'

export const NI_THEME = 'ni-dark'

export const COLORS = {
  primary: '#00b4d8',
  green: '#06d6a0',
  orange: '#ff9f1c',
  red: '#ef476f',
  purple: '#9d6bfa',
  yellow: '#ffd166',
  blue: '#4d9de0',
  gray: '#8d99ae',
  text: '#e0e1dd',
  textSub: '#8d99ae'
}

export const DIRECTION_COLORS: Record<string, string> = {
  inbound: '#4d9de0',
  outbound: '#06d6a0',
  internal: '#ff9f1c'
}

export const PROTOCOL_COLORS: Record<string, string> = {
  TCP: '#4d9de0',
  UDP: '#ff9f1c',
  ICMP: '#8d99ae',
  OTHER: '#06d6a0'
}

export function registerTheme() {
  echarts.registerTheme(NI_THEME, {
    backgroundColor: 'transparent',
    color: ['#00b4d8', '#06d6a0', '#ff9f1c', '#ef476f', '#9d6bfa', '#ffd166', '#4d9de0', '#48cae4'],
    textStyle: { color: '#e0e1dd', fontFamily: 'Rajdhani, "Microsoft YaHei", system-ui, sans-serif' },
    title: {
      textStyle: { color: '#e0e1dd', fontSize: 14, fontWeight: 600 },
      subtextStyle: { color: '#8d99ae' }
    },
    legend: {
      textStyle: { color: '#8d99ae', fontSize: 11 },
      inactiveColor: 'rgba(141,153,174,.35)',
      itemWidth: 12,
      itemHeight: 8,
      icon: 'roundRect'
    },
    grid: { top: 42, left: 12, right: 20, bottom: 8, containLabel: true },
    tooltip: {
      backgroundColor: 'rgba(10,22,40,.92)',
      borderColor: 'rgba(0,180,216,.35)',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#e0e1dd', fontSize: 12 },
      extraCssText: 'box-shadow:0 4px 18px rgba(0,0,0,.5);border-radius:6px;backdrop-filter:blur(4px);'
    },
    axisPointer: {
      lineStyle: { color: 'rgba(0,180,216,.45)' },
      crossStyle: { color: 'rgba(0,180,216,.45)' },
      label: { backgroundColor: '#0d2740', color: '#e0e1dd', borderColor: 'rgba(0,180,216,.4)', borderWidth: 1 }
    },
    categoryAxis: {
      axisLine: { lineStyle: { color: 'rgba(141,153,174,.28)' } },
      axisTick: { show: false },
      axisLabel: { color: '#8d99ae', fontSize: 11 },
      splitLine: { show: false },
      splitArea: { show: false }
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#8d99ae', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(141,153,174,.12)', type: 'dashed' } },
      splitArea: { show: false }
    },
    logAxis: {
      axisLine: { show: false },
      axisLabel: { color: '#8d99ae', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(141,153,174,.12)', type: 'dashed' } }
    },
    timeAxis: {
      axisLine: { lineStyle: { color: 'rgba(141,153,174,.28)' } },
      axisLabel: { color: '#8d99ae', fontSize: 11 },
      splitLine: { show: false }
    },
    line: { symbol: 'circle', symbolSize: 4, smooth: true, lineStyle: { width: 2 } },
    bar: { itemStyle: { borderRadius: [3, 3, 0, 0] } },
    pie: { itemStyle: { borderColor: '#0a1628', borderWidth: 2 }, label: { color: '#8d99ae', fontSize: 11 } },
    sankey: {
      nodeStyle: { borderRadius: 2 },
      lineStyle: { curveness: 0.5, opacity: 0.28 },
      label: { color: '#e0e1dd', fontSize: 11 }
    },
    dataZoom: {
      backgroundColor: 'rgba(141,153,174,.06)',
      fillerColor: 'rgba(0,180,216,.12)',
      borderColor: 'rgba(0,180,216,.25)',
      handleStyle: { color: '#00b4d8', borderColor: '#00b4d8' },
      moveHandleStyle: { color: '#00b4d8' },
      textStyle: { color: '#8d99ae' },
      dataBackground: {
        lineStyle: { color: 'rgba(0,180,216,.4)' },
        areaStyle: { color: 'rgba(0,180,216,.1)' }
      }
    }
  })
}
