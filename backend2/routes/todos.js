const express = require('express')
const router = express.Router()
const db = require('../db/index')

router.get('/', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId) || 0
        const status = req.query.status

        let sql = 'SELECT * FROM todo WHERE user_id = ? AND is_deleted = 0'
        let params = [userId]

        if (status !== undefined) {
            sql += ' AND status = ?'
            params.push(status)
        }

        sql += ' ORDER BY priority DESC, created_at DESC'

        const [results] = await db.query(sql, params)
        res.send({
            status: 0,
            message: '获取待办列表成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.post('/todos', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId) || 0
        const body = req.body

        const sql = 'INSERT INTO todo SET ?'
        const todoItem = {
            user_id: userId,
            title: body.title,
            priority: body.priority || 0,
            status: 0,
            remind_at: body.remind_at || null
        }

        const [results] = await db.query(sql, todoItem)
        if (results.affectedRows !== 1) {
            return res.status(400).send({ status: 1, message: '添加任务失败' })
        }

        res.send({
            status: 0,
            message: '添加任务成功',
            data: { id: results.insertId, ...todoItem }
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.put('/todos/:id', async (req, res) => {
    try {
        const id = req.params.id
        const body = req.body || {}
        const updates = []
        const params = []

        if (body.title !== undefined) {
            updates.push('title = ?')
            params.push(body.title)
        }
        if (body.priority !== undefined) {
            updates.push('priority = ?')
            params.push(body.priority)
        }
        if (body.status !== undefined) {
            updates.push('status = ?')
            params.push(body.status)
        }
        if (body.remind_at !== undefined) {
            updates.push('remind_at = ?')
            params.push(body.remind_at || null)
        }

        if (updates.length === 0) {
            return res.status(400).send({ status: 1, message: '缺少要更新的字段' })
        }

        const sql = `UPDATE todo SET ${updates.join(', ')} WHERE id = ?`
        params.push(id)

        const [results] = await db.query(sql, params)
        if (results.affectedRows !== 1) {
            return res.status(400).send({ status: 1, message: '更新任务失败' })
        }
        res.send({ status: 0, message: '任务更新成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.get('/reminders', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId) || 0
        const due = req.query.due === '1'
        let sql = 'SELECT * FROM todo WHERE remind_at IS NOT NULL AND is_deleted = 0'
        const params = []

        if (userId) {
            sql += ' AND user_id = ?'
            params.push(userId)
        }

        if (due) {
            sql += ' AND remind_at <= NOW() AND status = 0'
        }

        sql += ' ORDER BY remind_at ASC'

        const [results] = await db.query(sql, params)
        res.send({ status: 0, message: '获取提醒列表成功', data: results })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.put('/todos/:id/status', async (req, res) => {
    try {
        const id = req.params.id
        const status = parseInt(req.query.status)

        if (typeof status !== 'number' || Number.isNaN(status)) {
            return res.status(400).send({ status: 1, message: '缺少 status 参数' })
        }

        const sql = 'UPDATE todo SET status = ? WHERE id = ?'
        const [results] = await db.query(sql, [status, id])

        if (results.affectedRows !== 1) {
            return res.status(400).send({ status: 1, message: '更新状态失败' })
        }

        res.send({
            status: 0,
            message: '状态更新成功'
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.delete('/todos/:id', async (req, res) => {
    try {
        const id = req.params.id
        const sql = 'UPDATE todo SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND is_deleted = 0'
        const [results] = await db.query(sql, [id])

        if (results.affectedRows !== 1) {
            return res.status(400).send({ status: 1, message: '删除失败或待办不存在' })
        }

        res.send({ status: 0, message: '已移入回收站' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.post('/pomodoro', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId || req.body?.userId) || 0
        const duration = parseInt(req.query.duration || req.body?.duration)
        const date = req.body?.date || req.query.date || new Date().toISOString().slice(0, 10)

        if (!userId) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        if (!duration || Number.isNaN(duration) || duration <= 0) {
            return res.status(400).send({ status: 1, message: '专注时长必须大于0' })
        }

        const sql = 'INSERT INTO pomodoro_record (user_id, duration, date) VALUES (?, ?, ?)'
        const [results] = await db.query(sql, [userId, duration, date])
        res.send({ status: 0, message: '专注记录已保存', data: { id: results.insertId } })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.get('/pomodoro/stats', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId) || 0

        const sql = `
            SELECT 
                date, 
                SUM(duration) as total_duration 
            FROM 
                pomodoro_record 
            WHERE 
                user_id = ? 
                AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY 
                date 
            ORDER BY 
                date ASC
        `

        const [results] = await db.query(sql, userId)
        res.send({
            status: 0,
            message: '获取统计数据成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.get('/pomodoro/history', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId) || 0

        const sql = `
            SELECT id, duration, created_at, note
            FROM pomodoro_record
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 50
        `

        const [results] = await db.query(sql, userId)
        res.send({
            status: 0,
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.delete('/pomodoro/:id', async (req, res) => {
    try {
        const { id } = req.params
        const [result] = await db.query('DELETE FROM pomodoro_record WHERE id = ?', [id])
        if (result.affectedRows === 0) {
            return res.send({ status: 1, message: '记录不存在' })
        }
        res.send({ status: 0, message: '删除成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

router.put('/pomodoro/:id/note', async (req, res) => {
    try {
        const { id } = req.params
        const { note } = req.body

        const sql = 'UPDATE pomodoro_record SET note = ? WHERE id = ?'
        const [result] = await db.query(sql, [note || null, id])

        if (result.affectedRows === 0) {
            return res.send({ status: 1, message: '记录不存在' })
        }
        res.send({ status: 0, message: '备注更新成功' })
    } catch (err) {
        return res.status(500).send({ status: 1, message: err.message || err })
    }
})

module.exports = router