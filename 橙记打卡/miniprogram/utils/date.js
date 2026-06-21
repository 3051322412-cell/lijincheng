// utils/date.js - 日期工具函数

/**
 * 获取今天的日期字符串
 * @returns {string} 格式：2026-06-20
 */
function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * 获取当前月份的第一天
 * @returns {string} 格式：2026-06-01
 */
function getMonthStart() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}-01`
}

/**
 * 获取当前月份的最后一天
 * @returns {string} 格式：2026-06-30
 */
function getMonthEnd() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const lastDay = new Date(year, month, 0).getDate()
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
}

/**
 * 格式化日期显示
 * @param {string} dateStr - 日期字符串 2026-06-20
 * @returns {string} 6月20日
 */
function formatDateDisplay(dateStr) {
  const parts = dateStr.split('-')
  return `${parseInt(parts[1])}月${parseInt(parts[2])}日`
}

/**
 * 获取星期几
 * @param {string} dateStr - 日期字符串 2026-06-20
 * @returns {string} 星期六
 */
function getWeekDay(dateStr) {
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const date = new Date(dateStr)
  return weekdays[date.getDay()]
}

/**
 * 判断是否是今天
 * @param {string} dateStr - 日期字符串
 * @returns {boolean}
 */
function isToday(dateStr) {
  return dateStr === getToday()
}

/**
 * 计算连续打卡天数
 * @param {Array} checkins - 打卡记录数组
 * @param {string} today - 今天的日期
 * @returns {number} 连续天数
 */
function calcStreak(checkins, today) {
  if (!checkins || checkins.length === 0) return 0
  
  // 提取所有打卡日期
  const dates = checkins.map(item => item.checkDate).sort()
  
  let streak = 0
  let currentDate = today
  
  // 从今天往前推，检查每天是否有打卡
  while (true) {
    if (dates.includes(currentDate)) {
      streak++
      // 往前推一天
      const d = new Date(currentDate)
      d.setDate(d.getDate() - 1)
      currentDate = d.toISOString().slice(0, 10)
    } else {
      break
    }
  }
  
  return streak
}

module.exports = {
  getToday,
  getMonthStart,
  getMonthEnd,
  formatDateDisplay,
  getWeekDay,
  isToday,
  calcStreak
}