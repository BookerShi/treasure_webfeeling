import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      children: [
        { path: '', redirect: '/dashboard' },
        { path: 'dashboard', name: 'Dashboard', component: () => import('@/views/Dashboard.vue'), meta: { title: '整体画像' } },
        { path: 'flow', name: 'FlowDetail', component: () => import('@/views/FlowDetail.vue'), meta: { title: '单链路画像' } },
        { path: 'firewall', name: 'Firewall', component: () => import('@/views/Firewall.vue'), meta: { title: '防火墙监控' } },
        { path: 'devices', name: 'Devices', component: () => import('@/views/Devices.vue'), meta: { title: '设备画像' } },
        { path: 'sip', name: 'SipAnalysis', component: () => import('@/views/SipAnalysis.vue'), meta: { title: 'SIP 协议分析' } }
      ]
    }
  ]
})

export default router
