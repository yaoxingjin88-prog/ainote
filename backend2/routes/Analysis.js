const express = require('express')
const router = express.Router()
const db = require('../db/index')

router.get('/analysis/pie', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = `
            SELECT 
                c.name as categoryName, 
                COUNT(n.id) as count 
            FROM 
                categories c 
            LEFT JOIN 
                notes n ON c.id = n.category_id AND n.is_deleted = 0
            WHERE 
                c.user_id = ? 
            GROUP BY 
                c.id
        `

        const [results] = await db.query(sql, [userId])
        res.send({
            status: 0,
            message: '获取饼图数据成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '获取饼图数据失败', err: err })
    }
})

router.get('/analysis/stats', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = `
            SELECT COUNT(*) as totalNotes
            FROM notes
            WHERE user_id = ? AND is_deleted = 0
        `

        const [results] = await db.query(sql, [userId])
        res.send({
            status: 0,
            message: '获取统计数据成功',
            data: results[0] || { totalNotes: 0 }
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '获取统计数据失败', err: err })
    }
})

router.get('/analysis/line', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = `
            SELECT 
                DATE(created_at) as date, 
                COUNT(*) as count 
            FROM 
                notes 
            WHERE 
                is_deleted = 0 
                AND user_id = ?
                AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
            GROUP BY 
                DATE(created_at)
            ORDER BY 
                date ASC
        `

        const [results] = await db.query(sql, [userId])
        res.send({
            status: 0,
            message: '获取折线图数据成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '获取折线图数据失败', err: err })
    }
})

router.get('/analysis/bar', async (req, res) => {
    try {
        const userId = parseInt(req.query.userId)
        if (!userId || Number.isNaN(userId)) {
            return res.status(400).send({ status: 1, message: '缺少 userId 参数' })
        }

        const sql = `
            SELECT 
                c.name as categoryName, 
                COUNT(n.id) as count 
            FROM 
                categories c 
            LEFT JOIN 
                notes n ON c.id = n.category_id AND n.is_deleted = 1
            WHERE 
                c.user_id = ? 
            GROUP BY 
                c.id
        `

        const [results] = await db.query(sql, [userId])
        res.send({
            status: 0,
            message: '获取柱状图数据成功',
            data: results
        })
    } catch (err) {
        return res.status(500).send({ status: 1, message: '获取柱状图数据失败', err: err })
    }
})

module.exports = router