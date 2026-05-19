import request from './request'

export function getTodos(userId, status) {
  const params = { userId }
  if (status !== undefined && status !== null) {
    params.status = status
  }
  return request({
    url: '/todo/',
    method: 'get',
    params
  })
}

export function createTodo(data) {
  return request({
    url: '/todo/todos',
    method: 'post',
    params: { userId: data.userId },
    data: {
      title: data.title,
      priority: data.priority ?? 0,
      remind_at: data.remind_at || null,
      status: data.status ?? 0
    }
  })
}

export function updateTodo(id, data) {
  return request({
    url: `/todo/todos/${id}`,
    method: 'put',
    data
  })
}

export function updateTodoStatus(id, status) {
  return request({
    url: `/todo/todos/${id}/status`,
    method: 'put',
    params: { status }
  })
}

export function deleteTodo(id) {
  return request({
    url: `/todo/todos/${id}`,
    method: 'delete'
  })
}

export function getReminders(userId) {
  return request({
    url: '/todo/reminders',
    method: 'get',
    params: { userId }
  })
}

export function getDueReminders(userId) {
  return request({
    url: '/todo/reminders',
    method: 'get',
    params: { userId, due: '1' }
  })
}

export function submitPomodoro(userId, duration) {
  return request({
    url: '/todo/pomodoro',
    method: 'post',
    params: { userId, duration }
  })
}

export function getPomodoroStats(userId) {
  return request({
    url: '/todo/pomodoro/stats',
    method: 'get',
    params: { userId }
  })
}
