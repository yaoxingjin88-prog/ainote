const express = require('express')
const router = express.Router()
const db = require('../db/index')

// 软删除笔记
router.put('/delete/:id', async (req, res) => {
    try {
        const { id } = req.params
        const sql = 'UPDATE notes SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND is_deleted = 0'
        const [results] = await db.query(sql, [id])

        if (results.affectedRows === 0) {
            return res.send({ status: 1, message: '笔记不存在或已经被删除' })
        }
        res.send({ status: 0, message: '已成功移入回收站' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '删除失败', err })
    }
})

// 获取回收站列表（笔记 + 待办）
router.get('/recycle/list', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = `
            SELECT id, title, deleted_at, 'note' AS type FROM notes WHERE is_deleted = 1 AND user_id = ?
            UNION ALL
            SELECT id, title, deleted_at, 'todo' AS type FROM todo WHERE is_deleted = 1 AND user_id = ?
            ORDER BY deleted_at DESC
        `
        const [results] = await db.query(sql, [userId, userId])
        res.send({ status: 0, message: '获取回收站列表成功', data: results })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '获取失败', err })
    }
})

// 还原
router.put('/recycle/restore/:id', async (req, res) => {
    try {
        const { id } = req.params
        const userId = parseInt(req.query.userId)
        const type = req.query.type

        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        if (type === 'todo') {
            const sql = 'UPDATE todo SET is_deleted = 0, deleted_at = NULL WHERE id = ? AND user_id = ?'
            const [results] = await db.query(sql, [id, userId])
            if (results.affectedRows === 0) {
                return res.send({ status: 1, message: '还原失败或待办不存在' })
            }
        } else {
            const sql = 'UPDATE notes SET is_deleted = 0, deleted_at = NULL WHERE id = ? AND user_id = ?'
            const [results] = await db.query(sql, [id, userId])
            if (results.affectedRows === 0) {
                return res.send({ status: 1, message: '还原失败或笔记不存在' })
            }
        }
        res.send({ status: 0, message: '还原成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '还原失败', err })
    }
})

// 永久删除
router.delete('/recycle/permanent/:id', async (req, res) => {
    try {
        const { id } = req.params
        const userId = parseInt(req.query.userId)
        const type = req.query.type

        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        if (type === 'todo') {
            const sql = 'DELETE FROM todo WHERE id = ? AND is_deleted = 1 AND user_id = ?'
            const [results] = await db.query(sql, [id, userId])
            if (results.affectedRows === 0) {
                return res.send({ status: 1, message: '待办不存在' })
            }
        } else {
            const sql = 'DELETE FROM notes WHERE id = ? AND is_deleted = 1 AND user_id = ?'
            const [results] = await db.query(sql, [id, userId])
            if (results.affectedRows === 0) {
                return res.send({ status: 1, message: '笔记不存在' })
            }
        }
        res.send({ status: 0, message: '彻底删除成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '彻底删除失败', err })
    }
})

module.exports = router
