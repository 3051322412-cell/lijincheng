// pages/mine/mine.js
Page({
  data: {
    userInfo: {
      avatarUrl: '/images/coraline.jpg',      // 预设头像
      nickName: 'coraline', // 预设昵称
      openid: 'kiss-of-caroline'    // 预设ID
    },
    totalDays: 0,
    maxStreak: 0,
    totalCheckins: 0
  },

  onShow() {
    // 直接使用预设用户信息
    this.setData({
      'userInfo.avatarUrl': '/images/coraline.jpg',      // 你可以在下面填入头像链接
      'userInfo.nickName': 'coraline',
      'userInfo.openid': 'kiss-of-caroline'
    })
    
    // 从缓存加载统计数据
    this.loadStatsFromCache()
  },

  /**
   * 从缓存加载统计数据
   */
  loadStatsFromCache() {
    const stats = wx.getStorageSync('userStats')
    if (stats) {
      this.setData({
        totalDays: stats.totalDays || 0,
        maxStreak: stats.maxStreak || 0,
        totalCheckins: stats.totalCheckins || 0
      })
    } else {
      this.setData({
        totalDays: 0,
        maxStreak: 0,
        totalCheckins: 0
      })
    }
  },

  /**
   * 关于我们
   */
  showAbout() {
    wx.showModal({
      title: '关于橙记打卡',
      content: '🍊 伏记打卡\n\n一款简单好用的习惯养成工具。\n\n每日打卡，见证成长！\n\n版本：v1.0.0',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 使用帮助
   */
  showHelp() {
    wx.showModal({
      title: '使用帮助',
      content: '📖 使用指南\n\n1. 在「习惯管理」添加习惯\n2. 在「今日打卡」完成打卡\n3. 在「数据统计」查看进度\n\n坚持就是胜利！💪',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 清除缓存
   */
  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除本地缓存吗？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          wx.showToast({
            title: '缓存已清除',
            icon: 'success'
          })
          this.setData({
            'userInfo.avatarUrl': '',
            'userInfo.nickName': '橙记用户',
            'userInfo.openid': '橙记001',
            totalDays: 0,
            maxStreak: 0,
            totalCheckins: 0
          })
        }
      }
    })
  }
})