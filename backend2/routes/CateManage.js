const express = require('express')
const router = express.Router()
const db = require('../db/index')

router.get('/notes', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        const categoryId = req.query.category_id

        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        let sql = 'SELECT * FROM notes WHERE is_deleted = 0 AND user_id = ?'
        const params = [userId]

        if (categoryId) {
            sql += ' AND category_id = ?'
            params.push(categoryId)
        }

        const [results] = await db.query(sql, params)
        res.send({
            status: 0,
            message: '获取成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.get('/list', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = 'SELECT * FROM categories WHERE user_id = ?'
        const [results] = await db.query(sql, [userId])
        res.status(200).json({
            status: 0,
            message: '获取分类列表成功',
            data: results
        })
    } catch (err) {
        return res.status(500).json({
            status: 1,
            message: '数据库查询失败',
            error: err.message
        })
    }
})

router.post('/add', async (req, res) => {
    try {
        const userId = parseInt(req.body.userId || req.query.userId)
        const name = (req.body.name || req.query.name || '').trim()
        const parent_id = req.body.parent_id !== undefined
            ? parseInt(req.body.parent_id)
            : parseInt(req.query.parent_id) || 0

        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }
        if (!name) {
            return res.status(400).send({ status: 1, message: '分类名称不能为空' })
        }

        const sql = 'INSERT INTO categories (name, parent_id, user_id) VALUES (?, ?, ?)'
        const [results] = await db.query(sql, [name, parent_id, userId])
        res.send({ status: 0, message: '新增分类成功', data: { id: results.insertId } })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '新增失败', err: err.message || err })
    }
})

router.put('/update/:id', async (req, res) => {
    try {
        const { id } = req.params
        const userId = parseInt(req.body.userId || req.query.userId)
        const name = req.body.name || req.query.name
        const parent_id = (req.body.parent_id !== undefined ? parseInt(req.body.parent_id) : undefined)
            ?? (req.query.parent_id !== undefined ? parseInt(req.query.parent_id) : undefined)

        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }
        if (!name && parent_id === undefined) {
            return res.status(400).send({ status: 1, message: '缺少要更新的字段' })
        }

        const updates = []
        const params = []
        if (name) {
            updates.push('name = ?')
            params.push(name)
        }
        if (parent_id !== undefined && !Number.isNaN(parent_id)) {
            updates.push('parent_id = ?')
            params.push(parent_id)
        }

        const sql = `UPDATE categories SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`
        params.push(id, userId)

        const [results] = await db.query(sql, params)
        if (results.affectedRows !== 1) {
            return res.send({ status: 1, message: '分类不存在或修改失败' })
        }

        res.send({ status: 0, message: '修改分类成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '修改失败', err: err.message || err })
    }
})

router.delete('/delete/:id', async (req, res) => {
    try {
        const { id } = req.params
        const sql = 'DELETE FROM categories WHERE id = ?'
        const [results] = await db.query(sql, [id])

        if (results.affectedRows !== 1) {
            return res.send({ status: 1, message: '分类不存在或删除失败' })
        }

        res.send({ status: 0, message: '删除分类成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '删除失败', err: err })
    }
})

router.get('/stats', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sqlCategory = 'SELECT category_id, COUNT(*) as count FROM notes WHERE is_deleted = 0 AND user_id = ? GROUP BY category_id'
        const sqlTotal = 'SELECT COUNT(*) as total FROM notes WHERE is_deleted = 0 AND user_id = ?'

        const [categoryResults] = await db.query(sqlCategory, [userId])
        const [totalResults] = await db.query(sqlTotal, [userId])

        res.send({
            status: 0,
            data: {
                categoryStats: categoryResults,
                totalNotes: totalResults[0].total
            }
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

module.exports = router