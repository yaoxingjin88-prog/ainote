import request from './request'

export const noteApi = {
  getNotes(params) {
    return request.get('/notes', { params })
  },

  getNoteById(id) {
    return request.get(`/notes/${id}`)
  },

  createNote(data) {
    return request.post('/notes', data)
  },

  updateNote(id, data) {
    return request.put(`/notes/${id}`, data)
  },

  deleteNote(id) {
    return request.delete(`/notes/${id}`)
  },

  toggleFavorite(id) {
    return request.post(`/notes/${id}/favorite`)
  },

  togglePin(id) {
    return request.post(`/notes/${id}/pin`)
  },

  getTags() {
    return request.get('/notes/tags')
  },

  createTag(data) {
    return request.post('/notes/tags', data)
  },

  updateTag(id, data) {
    return request.put(`/notes/tags/${id}`, data)
  },

  deleteTag(id) {
    return request.delete(`/notes/tags/${id}`)
  }
}

export default noteApi
