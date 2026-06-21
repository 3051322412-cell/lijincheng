// pages/index/index.js
const dateUtil = require('../../utils/date.js')

Page({
  data: {
    todayDate: '',          // 今天日期显示
    weekDay: '',            // 星期几
    totalCount: 0,          // 总习惯数
    completedCount: 0,      // 已完成数
    progressPercent: 0,     // 完成百分比
    progressDeg: 0,         // 环形进度旋转角度
    motivationText: '',     // 鼓励语
    habits: [],             // 习惯列表（含今日打卡状态）
    todayStr: '',         // 今天的日期字符串 YYYY-MM-DD
    fabX: 0,           // 按钮X坐标
    fabY: 0,           // 按钮Y坐标
    fabTouchStartX: 0, // 触摸起始X
    fabTouchStartY: 0, // 触摸起始Y
    fabStartX: 0,      // 按钮起始X
    fabStartY: 0,      // 按钮起始Y
    isDragging: false, // 是否正在拖动
  },

  onLoad() {
    // 设置今天日期
    const today = dateUtil.getToday()
    this.setData({
      todayStr: today,
      todayDate: today.replace(/-/g, '/'),
      weekDay: dateUtil.getWeekDay(today),
    })

    // 获取屏幕宽度，初始化按钮在右下角
  const systemInfo = wx.getSystemInfoSync()
  const screenWidth = systemInfo.windowWidth
  const screenHeight = systemInfo.windowHeight
  
  // 按钮尺寸 112rpx ≈ 56px，右边距40rpx ≈ 20px，底部距离220rpx ≈ 110px
  const buttonSize = 56
  const marginRight = 20
  const marginBottom = 10
  
  this.setData({
    fabX: screenWidth - buttonSize - marginRight,
    fabY: screenHeight - buttonSize - marginBottom
  })
  },

  onShow() {
    // 每次页面显示时刷新数据
    this.loadData()
  },

  /**
   * 加载所有数据
   */
  async loadData() {
    try {
      wx.showLoading({ title: '加载中...' })
      
      // 1. 获取所有习惯
      const habitsRes = await wx.cloud.database().collection('habits')
        .where({ isActive: true })
        .get()
      
      const habits = habitsRes.data || []
      
      // 2. 获取今日所有打卡记录
      const checkinsRes = await wx.cloud.database().collection('checkins')
        .where({
          checkDate: this.data.todayStr
        })
        .get()
      
      const todayCheckins = checkinsRes.data || []
      const todayHabitIds = todayCheckins.map(item => item.habitId)
      
      // 3. 获取每个习惯的历史打卡记录（用于计算连续天数）
      const allCheckinsRes = await wx.cloud.database().collection('checkins')
        .get()
      const allCheckins = allCheckinsRes.data || []
      
      // 4. 组装数据
      let completedCount = 0
      const habitsWithStatus = habits.map(habit => {
        const todayChecked = todayHabitIds.includes(habit._id)
        if (todayChecked) completedCount++
        
        // 计算连续天数
        const habitCheckins = allCheckins.filter(c => c.habitId === habit._id)
        const streak = dateUtil.calcStreak(habitCheckins, this.data.todayStr)
        
        return {
          ...habit,
          todayChecked,
          streak
        }
      })
      
      // 5. 计算进度
      const totalCount = habitsWithStatus.length
      const progressPercent = totalCount > 0 
        ? Math.round((completedCount / totalCount) * 100) 
        : 0
      const progressDeg = (progressPercent / 100) * 360
      
      // 6. 获取鼓励语
      const motivationText = this.getMotivation(progressPercent)
      
      this.setData({
        habits: habitsWithStatus,
        totalCount,
        completedCount,
        progressPercent,
        progressDeg,
        motivationText
      })
      
      wx.hideLoading()
      
    } catch (err) {
      wx.hideLoading()
      console.error('加载数据失败:', err)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 获取鼓励语
   */
  getMotivation(percent) {
    if (percent === 0) return '🌱 今天还没有打卡，开始吧！'
    if (percent < 30) return '💪 好的开始是成功的一半！'
    if (percent < 50) return '🌟 继续加油，你可以的！'
    if (percent < 80) return '🔥 太棒了，坚持就是胜利！'
    if (percent < 100) return '🎯 就差一点了，冲呀！'
    if (percent === 100) return '🎉 完美！今天全部完成！你太棒了！'
    return '✨ 继续坚持，养成好习惯！'
  },

  /**
   * 打卡/取消打卡
   */
  async handleCheckin(e) {
    const habitId = e.currentTarget.dataset.id
    const index = e.currentTarget.dataset.index
    const habit = this.data.habits[index]
    
    if (!habit) return
    
    const today = this.data.todayStr
    
    try {
      if (habit.todayChecked) {
        // ===== 取消打卡：不用 loading，直接 toast =====
        const res = await wx.cloud.database().collection('checkins')
          .where({
            habitId: habitId,
            checkDate: today
          })
          .get()
        
        if (res.data.length > 0) {
          await wx.cloud.database().collection('checkins')
            .doc(res.data[0]._id)
            .remove()
        }
        
        wx.showToast({
          title: '已取消打卡',
          icon: 'none'
        })
        
      } else {
        // ===== 打卡：用 loading =====
        wx.showLoading({ title: '打卡中...' })
        
        await wx.cloud.database().collection('checkins').add({
          data: {
            habitId: habitId,
            checkDate: today,
            createTime: Date.now()
          }
        })
        
        wx.hideLoading()
        wx.showToast({
          title: '🎉 打卡成功！',
          icon: 'success'
        })
      }
      
      // 延迟刷新数据，让 toast 先显示
      setTimeout(() => {
        this.loadData()
      }, 300)
      
    } catch (err) {
      wx.hideLoading()
      console.error('打卡操作失败:', err)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 跳转到习惯管理页
   */
  goToHabits() {
    wx.switchTab({
      url: '/pages/habits/habits'
    })
  },

  // ===== 可拖动按钮触摸事件 =====
onFabTouchStart(e) {
  const touch = e.touches[0]
  this.setData({
    fabTouchStartX: touch.clientX,
    fabTouchStartY: touch.clientY,
    fabStartX: this.data.fabX,
    fabStartY: this.data.fabY,
    isDragging: false
  })
},

onFabTouchMove(e) {
  const touch = e.touches[0]
  const deltaX = touch.clientX - this.data.fabTouchStartX
  const deltaY = touch.clientY - this.data.fabTouchStartY
  
  if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
    this.setData({ isDragging: true })
  }
  
  const systemInfo = wx.getSystemInfoSync()
  const buttonSize = 56
  const maxX = systemInfo.windowWidth - buttonSize
  const maxY = systemInfo.windowHeight - buttonSize
  
  let newX = this.data.fabStartX + deltaX
  let newY = this.data.fabStartY + deltaY
  
  newX = Math.max(0, Math.min(newX, maxX))
  newY = Math.max(0, Math.min(newY, maxY))
  
  this.setData({
    fabX: newX,
    fabY: newY
  })
},

onFabTouchEnd(e) {
  if (this.data.isDragging) {
    this.setData({ isDragging: false })
    return
  }
  this.goToHabits()
},
})