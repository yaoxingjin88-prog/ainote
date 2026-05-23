const express = require('express')
const router = express.Router()
const db = require('../db/index')
const { authenticateToken } = require('../middleware/auth')

// 获取笔记列表
// GET /api/notes
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { page = 1, pageSize = 10, search, tagId, category_id, isFavorite, isPinned } = req.query

    let query = `
      SELECT n.*, GROUP_CONCAT(t.id, '|', t.name, '|', t.color) as tags
      FROM notes n
      LEFT JOIN note_tags nt ON n.id = nt.note_id
      LEFT JOIN tags t ON nt.tag_id = t.id
      WHERE n.user_id = ? AND n.is_deleted = 0
    `
    const params = [userId]

    if (search) {
      query += ' AND (n.title LIKE ? OR n.content LIKE ?)'
      params.push(`%${search}%`, `%${search}%`)
    }

    if (tagId) {
      query += ' AND nt.tag_id = ?'
      params.push(tagId)
    }

    if (category_id) {
      query += ' AND n.category_id = ?'
      params.push(category_id)
    }

    if (isFavorite === 'true') {
      query += ' AND n.is_favorite = 1'
    }

    if (isPinned === 'true') {
      query += ' AND n.is_pinned = 1'
    }

    query += ' GROUP BY n.id ORDER BY n.is_pinned DESC, n.updated_at DESC'

    const offset = (page - 1) * pageSize
    const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(DISTINCT n.id) as count FROM')

    const [countRows] = await db.query(countQuery, params)
    const total = countRows.length > 0 ? countRows[0].count : 0

    query += ' LIMIT ? OFFSET ?'
    params.push(parseInt(pageSize), parseInt(offset))

    const [rows] = await db.query(query, params)

    const notes = rows.map(note => {
      const tags = note.tags ? note.tags.split(',').map(tag => {
        const [id, name, color] = tag.split('|')
        return { id: parseInt(id), name, color }
      }) : []
      return {
        ...note,
        tags,
        isFavorite: note.is_favorite === 1,
        isPinned: note.is_pinned === 1
      }
    })

    res.send({
      status: 0,
      message: '获取成功',
      data: { list: notes, total, page: parseInt(page), pageSize: parseInt(pageSize) }
    })
  } catch (error) {
    console.error('获取笔记列表失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 创建笔记
// POST /api/notes
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { title, content, content_type = 'markdown', category_id = 0, tags = [] } = req.body

    if (!title || title.trim().length === 0) {
      return res.status(400).send({ status: 1, message: '标题不能为空' })
    }

    const [result] = await db.query(
      'INSERT INTO notes (user_id, title, content, content_type, category_id) VALUES (?, ?, ?, ?, ?)',
      [userId, title.trim(), content || '', content_type, category_id]
    )

    const noteId = result.insertId
    await handleNoteTags(noteId, userId, tags)

    res.send({
      status: 0,
      message: '创建成功',
      data: { id: noteId }
    })
  } catch (error) {
    console.error('创建笔记失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 获取标签列表
// GET /api/notes/tags
router.get('/tags', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id

    const [rows] = await db.query(`
      SELECT t.*, COUNT(nt.note_id) as noteCount
      FROM tags t
      LEFT JOIN note_tags nt ON t.id = nt.tag_id
      WHERE t.user_id = ?
      GROUP BY t.id
      ORDER BY noteCount DESC
    `, [userId])

    res.send({ status: 0, data: rows })
  } catch (error) {
    console.error('获取标签列表失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 创建标签
// POST /api/notes/tags
router.post('/tags', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { name, color = '#3b82f6' } = req.body

    if (!name || name.trim().length === 0) {
      return res.status(400).send({ status: 1, message: '标签名称不能为空' })
    }

    if (name.length > 20) {
      return res.status(400).send({ status: 1, message: '标签名称最长20个字符' })
    }

    const [result] = await db.query(
      'INSERT INTO tags (user_id, name, color) VALUES (?, ?, ?)',
      [userId, name.trim(), color]
    )

    res.send({
      status: 0,
      message: '创建成功',
      data: { id: result.insertId, name: name.trim(), color }
    })
  } catch (error) {
    console.error('创建标签失败:', error)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).send({ status: 1, message: '标签名称已存在' })
    }
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 更新标签
// PUT /api/notes/tags/:id
router.put('/tags/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params
    const { name, color } = req.body

    const [checkRows] = await db.query(
      'SELECT id FROM tags WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '标签不存在' })
    }

    if (name && (name.length > 20 || name.trim().length === 0)) {
      return res.status(400).send({ status: 1, message: '标签名称无效' })
    }

    const updateFields = []
    const params = []

    if (name) {
      updateFields.push('name = ?')
      params.push(name.trim())
    }
    if (color) {
      updateFields.push('color = ?')
      params.push(color)
    }
    params.push(id)

    if (updateFields.length === 0) {
      return res.status(400).send({ status: 1, message: '请提供要更新的字段' })
    }

    await db.query(`UPDATE tags SET ${updateFields.join(', ')} WHERE id = ?`, params)

    res.send({ status: 0, message: '更新成功' })
  } catch (error) {
    console.error('更新标签失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 删除标签
// DELETE /api/notes/tags/:id
router.delete('/tags/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params

    const [checkRows] = await db.query(
      'SELECT id FROM tags WHERE id = ? AND user_id = ?',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '标签不存在' })
    }

    await db.query('DELETE FROM note_tags WHERE tag_id = ?', [id])
    await db.query('DELETE FROM tags WHERE id = ?', [id])

    res.send({ status: 0, message: '删除成功' })
  } catch (error) {
    console.error('删除标签失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 获取笔记详情
// GET /api/notes/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params

    const [rows] = await db.query(`
      SELECT n.*, GROUP_CONCAT(t.id, '|', t.name, '|', t.color) as tags
      FROM notes n
      LEFT JOIN note_tags nt ON n.id = nt.note_id
      LEFT JOIN tags t ON nt.tag_id = t.id
      WHERE n.id = ? AND n.user_id = ? AND n.is_deleted = 0
      GROUP BY n.id
    `, [id, userId])

    if (rows.length === 0) {
      return res.status(404).send({ status: 1, message: '笔记不存在' })
    }

    const note = rows[0]
    const tags = note.tags ? note.tags.split(',').map(tag => {
      const [id, name, color] = tag.split('|')
      return { id: parseInt(id), name, color }
    }) : []

    res.send({
      status: 0,
      data: {
        ...note,
        tags,
        isFavorite: note.is_favorite === 1,
        isPinned: note.is_pinned === 1
      }
    })
  } catch (error) {
    console.error('获取笔记详情失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 更新笔记
// PUT /api/notes/:id
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params
    const { title, content, content_type, category_id, tags = [] } = req.body

    const [checkRows] = await db.query(
      'SELECT id FROM notes WHERE id = ? AND user_id = ? AND is_deleted = 0',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '笔记不存在' })
    }

    if (!title || title.trim().length === 0) {
      return res.status(400).send({ status: 1, message: '标题不能为空' })
    }

    const updateFields = ['title = ?', 'content = ?']
    const params = [title.trim(), content || '']

    if (content_type) {
      updateFields.push('content_type = ?')
      params.push(content_type)
    }
    if (category_id !== undefined) {
      updateFields.push('category_id = ?')
      params.push(category_id)
    }
    params.push(id)

    await db.query(`UPDATE notes SET ${updateFields.join(', ')} WHERE id = ?`, params)
    await handleNoteTags(id, userId, tags)

    res.send({ status: 0, message: '更新成功' })
  } catch (error) {
    console.error('更新笔记失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 删除笔记（软删除，进入回收站）
// DELETE /api/notes/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params

    const [checkRows] = await db.query(
      'SELECT id FROM notes WHERE id = ? AND user_id = ? AND is_deleted = 0',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '笔记不存在' })
    }

    await db.query(
      'UPDATE notes SET is_deleted = 1, deleted_at = NOW() WHERE id = ?',
      [id]
    )

    res.send({ status: 0, message: '删除成功' })
  } catch (error) {
    console.error('删除笔记失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 切换收藏状态
// POST /api/notes/:id/favorite
router.post('/:id/favorite', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params

    const [checkRows] = await db.query(
      'SELECT is_favorite FROM notes WHERE id = ? AND user_id = ? AND is_deleted = 0',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '笔记不存在' })
    }

    const isFavorite = checkRows[0].is_favorite === 1 ? 0 : 1
    await db.query('UPDATE notes SET is_favorite = ? WHERE id = ?', [isFavorite, id])

    res.send({
      status: 0,
      message: isFavorite ? '已收藏' : '已取消收藏',
      data: { isFavorite: isFavorite === 1 }
    })
  } catch (error) {
    console.error('切换收藏状态失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 切换置顶状态
// POST /api/notes/:id/pin
router.post('/:id/pin', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { id } = req.params

    const [checkRows] = await db.query(
      'SELECT is_pinned FROM notes WHERE id = ? AND user_id = ? AND is_deleted = 0',
      [id, userId]
    )

    if (checkRows.length === 0) {
      return res.status(404).send({ status: 1, message: '笔记不存在' })
    }

    const isPinned = checkRows[0].is_pinned === 1 ? 0 : 1
    await db.query('UPDATE notes SET is_pinned = ? WHERE id = ?', [isPinned, id])

    res.send({
      status: 0,
      message: isPinned ? '已置顶' : '已取消置顶',
      data: { isPinned: isPinned === 1 }
    })
  } catch (error) {
    console.error('切换置顶状态失败:', error)
    res.status(500).send({ status: 1, message: '服务器错误' })
  }
})

// 处理笔记标签关联
async function handleNoteTags(noteId, userId, tags) {
  await db.query('DELETE FROM note_tags WHERE note_id = ?', [noteId])

  for (const tag of tags) {
    if (tag.id) {
      const [exists] = await db.query(
        'SELECT id FROM tags WHERE id = ? AND user_id = ?',
        [tag.id, userId]
      )
      if (exists.length > 0) {
        await db.query('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)', [noteId, tag.id])
      }
    } else if (tag.name) {
      const [result] = await db.query(
        'INSERT IGNORE INTO tags (user_id, name, color) VALUES (?, ?, ?)',
        [userId, tag.name.trim(), tag.color || '#3b82f6']
      )
      if (result.affectedRows > 0) {
        await db.query('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)', [noteId, result.insertId])
      } else {
        const [tagRow] = await db.query(
          'SELECT id FROM tags WHERE user_id = ? AND name = ?',
          [userId, tag.name.trim()]
        )
        if (tagRow.length > 0) {
          await db.query('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)', [noteId, tagRow[0].id])
        }
      }
    }
  }
}

module.exports = router
