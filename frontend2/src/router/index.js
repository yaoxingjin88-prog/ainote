import { createRouter, createWebHistory } from 'vue-router'
import Layout from '../layouts/Layout.vue'
import Profile from '../views/Profile.vue'
import Settings from '../views/Settings.vue'
import Login from '../views/Login.vue'
import GoogleCallback from '../views/GoogleCallback.vue'
import GiteeCallback from '../views/GiteeCallback.vue'
import CategoryManage from '../views/CategoryManage.vue'
import DataAnalysis from '../views/DataAnalysis.vue'
import Pomodoro from '../views/Pomodoro.vue'
import RecycleBin from '../views/RecycleBin.vue'
import Reminder from '../views/Reminder.vue'
import TodoList from '../views/TodoList.vue'
import NoteList from '../views/NoteList.vue'
import NoteDetail from '../views/NoteDetail.vue'
import NoteEdit from '../views/NoteEdit.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { public: true }
  },
  {
    path: '/login/google/callback',
    name: 'GoogleCallback',
    component: GoogleCallback,
    meta: { public: true }
  },
  {
    path: '/login/gitee/callback',
    name: 'GiteeCallback',
    component: GiteeCallback,
    meta: { public: true }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/data-analysis',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'profile',
        name: 'Profile',
        component: Profile,
        meta: { title: '个人中心', requiresAuth: true }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: Settings,
        meta: { title: '系统偏好', requiresAuth: true }
      },
      {
        path: 'category-manage',
        name: 'CategoryManage',
        component: CategoryManage,
        meta: { title: '分类管理', requiresAuth: true }
      },
      {
        path: 'data-analysis',
        name: 'DataAnalysis',
        component: DataAnalysis,
        meta: { title: '数据分析', requiresAuth: true }
      },
      {
        path: 'pomodoro',
        name: 'Pomodoro',
        component: Pomodoro,
        meta: { title: '番茄钟', requiresAuth: true }
      },
      {
        path: 'recycle-bin',
        name: 'RecycleBin',
        component: RecycleBin,
        meta: { title: '回收站', requiresAuth: true }
      },
      {
        path: 'reminder',
        name: 'Reminder',
        component: Reminder,
        meta: { title: '提醒', requiresAuth: true }
      },
      {
        path: 'todo-list',
        name: 'TodoList',
        component: TodoList,
        meta: { title: '待办事项', requiresAuth: true }
      },
      {
        path: 'notes',
        name: 'NoteList',
        component: NoteList,
        meta: { title: '智能笔记', requiresAuth: true }
      },
      {
        path: 'notes/edit/:id?',
        name: 'NoteEdit',
        component: NoteEdit,
        meta: { title: '编辑笔记', requiresAuth: true }
      },
      {
        path: 'notes/:id',
        name: 'NoteDetail',
        component: NoteDetail,
        meta: { title: '笔记详情', requiresAuth: true }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to) => {
  const token = localStorage.getItem('token')
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)

  if (to.meta.public) {
    if (token) return '/'
  } else if (requiresAuth) {
    if (!token) return '/login'
  }
})

export default router
