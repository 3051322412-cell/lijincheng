// pages/statistics/statistics.js
const dateUtil = require('../../utils/date.js')

Page({
  data: {
    totalHabits: 0,
    monthCheckins: 0,
    totalCheckins: 0,
    year: 0,
    month: 0,
    weekLabels: ['日', '一', '二', '三', '四', '五', '六'],
    emptyDays: [],
    days: [],
    rankList: []
  },

  onShow() {
    this.loadStatistics()
  },

  async loadStatistics() {
    try {
      wx.showLoading({ title: '加载中...' })
      
      const db = wx.cloud.database()
      const today = dateUtil.getToday()
      const monthStart = dateUtil.getMonthStart()
      const monthEnd = dateUtil.getMonthEnd()
      
      // 1. 获取所有习惯
      const habitsRes = await db.collection('habits')
        .where({ isActive: true })
        .get()
      const habits = habitsRes.data || []
      
      // 2. 获取所有打卡记录
      const checkinsRes = await db.collection('checkins').get()
      const allCheckins = checkinsRes.data || []
      
      // 3. 总打卡次数
      const totalCheckins = allCheckins.length
      
      // 4. 本月打卡次数
      const monthCheckins = allCheckins.filter(c => 
        c.checkDate >= monthStart && c.checkDate <= monthEnd
      ).length
      
      // 5. 生成日历数据
      const now = new Date()
      const year = now.getFullYear()
      const month = now.getMonth() + 1
      const firstDay = new Date(year, month - 1, 1).getDay()
      const daysInMonth = new Date(year, month, 0).getDate()
      
      // 月初空白天数
      const emptyDays = Array(firstDay).fill(0)
      
      // 构建每日数据
      const days = []
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        const checked = allCheckins.some(c => c.checkDate === dateStr)
        days.push({
          day: d,
          date: dateStr,
          checked
        })
      }
      
      // 6. 排行榜（按连续天数排序）
      const rankList = habits.map(habit => {
        const habitCheckins = allCheckins.filter(c => c.habitId === habit._id)
        const streak = dateUtil.calcStreak(habitCheckins, today)
        return {
          ...habit,
          streak
        }
      }).sort((a, b) => b.streak - a.streak).slice(0, 10)  // 取前10名
      
      this.setData({
        totalHabits: habits.length,
        monthCheckins,
        totalCheckins,
        year,
        month,
        emptyDays,
        days,
        rankList
      })
      
      wx.hideLoading()
      
    } catch (err) {
      wx.hideLoading()
      console.error('加载统计数据失败:', err)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 点击某一天
   */
  onDayTap(e) {
    const date = e.currentTarget.dataset.date
    wx.showToast({
      title: dateUtil.formatDateDisplay(date),
      icon: 'none'
    })
  }
})