// pages/habits/habits.js
Page({
  data: {
    habits: [],
    totalCount: 0,
    activeCount: 0,
    showModal: false,
    newName: '',
    selectedIcon: '✅',
    selectedColor: '#667eea',
    // 图标列表
    iconList: ['🌅', '📚', '💪', '💧', '🏃', '🧘', '🎯', '✍️', '🎨', '🎵', '🧠', '💤', '🥗', '🚶', '🧹', '📖', '🎸', '🧵'],
    // 颜色列表
    colorList: ['#FF6B6B', '#FF9F43', '#FECA57', '#48DBFB', '#0ABDE3', '#10AC84', '#EE5A24', '#5F27CD', '#341F97', '#FF6FB7', '#A29BFE', '#FD79A8']
  },

  onShow() {
    // 只在首次加载或数据为空时加载，避免切换页面时刷新重置状态
    if (this.data.habits.length === 0) {
      this.loadHabits()
    }
  },

  /**
   * 加载习惯列表
   */
  async loadHabits() {
    try {
      wx.showLoading({ title: '加载中...' })
      
      const res = await wx.cloud.database().collection('habits')
        .limit(100)
        .orderBy('createTime', 'desc')
        .get()
      
      const habits = res.data || []
      const totalCount = habits.length
      const activeCount = habits.filter(h => h.isActive).length
      
      this.setData({
        habits,
        totalCount,
        activeCount
      })
      
      wx.hideLoading()
    } catch (err) {
      wx.hideLoading()
      console.error('加载习惯失败:', err)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 显示添加弹窗
   */
  showAddModal() {
    this.setData({
      showModal: true,
      newName: '',
      selectedIcon: '✅',
      selectedColor: '#667eea'
    })
  },

  /**
   * 隐藏添加弹窗
   */
  hideModal() {
    this.setData({ showModal: false })
  },

  /**
   * 阻止点击穿透
   */
  stopPropagation() {},

  /**
   * 输入习惯名称
   */
  onNameInput(e) {
    this.setData({ newName: e.detail.value })
  },

  /**
   * 选择图标
   */
  selectIcon(e) {
    this.setData({ selectedIcon: e.currentTarget.dataset.icon })
  },

  /**
   * 选择颜色
   */
  selectColor(e) {
    this.setData({ selectedColor: e.currentTarget.dataset.color })
  },

  /**
   * 添加习惯
   */
  async addHabit() {
    const { newName, selectedIcon, selectedColor } = this.data
    
    if (!newName.trim()) {
      wx.showToast({ title: '请输入习惯名称', icon: 'none' })
      return
    }
    
    try {
      wx.showLoading({ title: '添加中...' })
      
      await wx.cloud.database().collection('habits').add({
        data: {
          name: newName.trim(),
          icon: selectedIcon,
          color: selectedColor,
          isActive: true,
          createTime: Date.now()
        }
      })
      
      wx.hideLoading()
      wx.showToast({ title: '添加成功 🎉', icon: 'success' })
      
      // 先关闭弹窗
      this.hideModal()
      
      // 延迟刷新数据，让弹窗关闭动画完成
      setTimeout(() => {
        this.loadHabits()
      }, 300)
      
    } catch (err) {
      wx.hideLoading()
      console.error('添加习惯失败:', err)
      wx.showToast({ title: '添加失败，请重试', icon: 'none' })
    }
  },

  /**
   * 切换习惯状态（启用/暂停）
   */
  async toggleStatus(e) {
    const id = e.currentTarget.dataset.id
    const index = e.currentTarget.dataset.index
    const habit = this.data.habits[index]
    
    if (!habit) {
      console.error('未找到对应习惯')
      return
    }
    
    // 计算新状态
    const newStatus = !habit.isActive
    
    try {
      wx.showLoading({ title: '更新中...' })
      
      await wx.cloud.database().collection('habits')
        .doc(id)
        .update({
          data: {
            isActive: newStatus
          }
        })
      
      wx.hideLoading()
      
      // 更新本地数据（不重新加载，避免状态被重置）
      const habits = this.data.habits
      habits[index].isActive = newStatus
      const activeCount = habits.filter(h => h.isActive).length
      
      this.setData({ 
        habits: habits, 
        activeCount: activeCount 
      })
      
      // 用新状态显示提示
      wx.showToast({
        title: newStatus ? '已启用' : '已暂停',
        icon: 'success'
      })
      
    } catch (err) {
      wx.hideLoading()
      console.error('切换状态失败:', err)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      })
    }
  },

  /**
   * 删除习惯（确认后删除）
   */
  deleteHabit(e) {
    const id = e.currentTarget.dataset.id
    const index = e.currentTarget.dataset.index
    const habit = this.data.habits[index]
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除「${habit.name}」吗？相关的打卡记录也会被删除。`,
      success: async (res) => {
        if (res.confirm) {
          await this.confirmDelete(id, index)
        }
      }
    })
  },
  
  /**
   * 确认删除
   */
  async confirmDelete(id, index) {
    try {
      wx.showLoading({ title: '删除中...' })
      
      // 删除习惯
      await wx.cloud.database().collection('habits').doc(id).remove()
      
      // 删除相关的打卡记录
      const checkinsRes = await wx.cloud.database().collection('checkins')
        .where({ habitId: id })
        .get()
      
      for (const item of checkinsRes.data) {
        await wx.cloud.database().collection('checkins').doc(item._id).remove()
      }
      
      wx.hideLoading()
      wx.showToast({ title: '删除成功', icon: 'success' })
      
      // 延迟刷新数据，让 toast 先显示
      setTimeout(() => {
        this.loadHabits()
      }, 300)
      
    } catch (err) {
      wx.hideLoading()
      console.error('删除失败:', err)
      wx.showToast({ title: '删除失败，请重试', icon: 'none' })
    }
  }
  
})