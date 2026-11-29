module.exports = {
  name: 'Agent 实验室',
  desc: 'Agent Runtime Harness 演示：项目助手对话与 Trace 回放',
  homePage: '/eval?proj_key=lab&key=agent-eval',
  menu: [{
    key: 'project-assistant-chat',
    name: '项目助手',
    menuType: 'module',
    moduleType: 'custom',
    customConfig: {
      path: '/agent'
    }
  },{
    key: 'agent-trace',
    name: 'Agent Trace',
    menuType: 'module',
    moduleType: 'custom',
    customConfig: {
      path: '/trace'
    }
  },{
    key: 'agent-eval',
    name: 'Agent 回归',
    menuType: 'module',
    moduleType: 'custom',
    customConfig: {
      path: '/eval'
    }
  }]
}
