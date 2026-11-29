export default ({ routes, siderRoutes}) => {
  // 头部路由
  routes.push({
    path: '/view/dashboard/todo', 
    component: () => import('./todo/todo.vue')
  })

  // Agent 实验室（T7）
  routes.push({
    path: '/view/dashboard/agent',
    component: () => import('./agent/agent.vue')
  })

  // Trace 回放（T7）
  routes.push({
    path: '/view/dashboard/trace',
    component: () => import('./trace/trace.vue')
  })

  // Agent 回归报告（T11）
  routes.push({
    path: '/view/dashboard/eval',
    component: () => import('./eval/eval.vue')
  })

  // 侧边路由
  siderRoutes.push({
    path: 'todo',
    component: () => import('./todo/todo.vue')
  })
}

