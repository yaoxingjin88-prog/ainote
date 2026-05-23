<script setup>import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import { ElCard, ElStatistic, ElRow, ElCol, ElMessage } from 'element-plus';
import { Document, Folder, List, CircleCheck, Star, Timer, DataLine, Sunny, Moon, PartlyCloudy, Plus } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import { useUserProfile } from '../composables/useUserProfile';
import { useTheme } from '../stores/theme';
import { getCategories } from '../api/category';
import { getTodos } from '../api/todo';
import { getPieAnalysis, getLineAnalysis, getBarAnalysis, getStatsAnalysis } from '../api/analysis';

// 轮播图数据
const carouselItems = ref([
  {
    icon: Document,
    gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.35) 0%, rgba(6, 182, 212, 0.25) 100%)',
    title: '智能笔记',
    desc: '支持富文本与 Markdown 双模式编辑，让记录更高效'
  },
  {
    icon: Timer,
    gradient: 'linear-gradient(135deg, rgba(34, 197, 94, 0.35) 0%, rgba(16, 185, 129, 0.25) 100%)',
    title: '番茄钟',
    desc: '科学的时间管理方法，提升专注力与工作效率'
  },
  {
    icon: DataLine,
    gradient: 'linear-gradient(135deg, rgba(168, 85, 247, 0.35) 0%, rgba(236, 72, 153, 0.25) 100%)',
    title: '数据分析',
    desc: '可视化统计图表，直观了解你的学习与工作数据'
  },
  {
    icon: Star,
    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.35) 0%, rgba(249, 115, 22, 0.25) 100%)',
    title: '星记',
    desc: '简洁优雅的笔记应用，记录你的每一个灵感瞬间'
  }
]);

// 问候语计算
const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return { text: '夜深了，注意休息', icon: Moon, color: '#6366f1' };
  if (hour < 9) return { text: '早上好，开启美好一天', icon: Sunny, color: '#f59e0b' };
  if (hour < 12) return { text: '上午好，保持专注', icon: Sunny, color: '#f59e0b' };
  if (hour < 14) return { text: '中午好，适当休息', icon: PartlyCloudy, color: '#f97316' };
  if (hour < 18) return { text: '下午好，继续加油', icon: Sunny, color: '#f59e0b' };
  return { text: '晚上好，今天辛苦了', icon: Moon, color: '#6366f1' };
});
const { user, fetchUserProfile } = useUserProfile();
const { theme } = useTheme();

// 头像URL处理
const getAvatarUrl = (avatar) => {
  if (!avatar) return '';
  // 如果是相对路径，拼接完整URL
  return avatar.startsWith('http') ? avatar : `http://localhost:3000${avatar}`;
};
const stats = ref({
 totalNotes: 0,
 totalCategories: 0,
 totalTodos: 0,
 completedTodos: 0
});
const loading = ref(false);
let pieChart = null;
let lineChart = null;
let barChart = null;
const pieChartRef = ref(null);
const lineChartRef = ref(null);
const barChartRef = ref(null);
const loadStats = async () => {
 if (!user.id) {
 return;
 }
 loading.value = true;
 try {
 const categories = await getCategories(user.id);
 const todos = await getTodos(user.id);
 stats.value.totalCategories = Array.isArray(categories) ? categories.length : 0;
 stats.value.totalTodos = Array.isArray(todos) ? todos.length : 0;
 stats.value.completedTodos = Array.isArray(todos) ? todos.filter(item => item.status === 1).length : 0;

 const statsData = await getStatsAnalysis(user.id);
 stats.value.totalNotes = statsData?.totalNotes || 0;
 }
 catch (error) {
 console.error('加载统计失败：', error);
 ElMessage.error('加载统计数据失败，请稍后重试');
 }
 finally {
 loading.value = false;
 }
};
const initCharts = async () => {
 if (!user.id)
 return;
 try {
 const pieData = await getPieAnalysis(user.id);
 const lineData = await getLineAnalysis(user.id);
 const barData = await getBarAnalysis(user.id);
 const isDark = theme.value === 'dark';
 const textColor = isDark ? '#d1d5db' : '#64748b';
 const lineColor = isDark ? '#4b5563' : '#e2e8f0';
 const bgColor = isDark ? 'transparent' : '#ffffff';
 const formatDate = (val) => {
   const d = new Date(val);
   const m = String(d.getMonth() + 1).padStart(2, '0');
   const day = String(d.getDate()).padStart(2, '0');
   return `${m}-${day}`;
 };
 if (pieChartRef.value) {
 pieChart = echarts.init(pieChartRef.value, isDark ? 'dark' : 'light');
 pieChart.setOption({
 backgroundColor: bgColor,
 title: {
 text: '分类统计',
 left: 'center',
 textStyle: {
 color: textColor
 }
 },
 tooltip: {
 trigger: 'item',
 formatter: '{b}: {c} ({d}%)'
 },
 legend: {
 orient: 'horizontal',
 bottom: 10,
 textStyle: {
 color: textColor
 }
 },
 series: [
 {
 name: '分类',
 type: 'pie',
 radius: ['40%', '70%'],
 avoidLabelOverlap: false,
 itemStyle: {
 borderRadius: 10,
 borderColor: isDark ? '#374151' : '#fff',
 borderWidth: 2
 },
 label: {
 show: false,
 position: 'center'
 },
 emphasis: {
 label: {
 show: true,
 fontSize: 18,
 fontWeight: 'bold',
 color: isDark ? '#fff' : '#1f2937'
 }
 },
 labelLine: {
 show: false
 },
 data: Array.isArray(pieData) ? pieData.map((item, index) => ({
 value: item.count,
 name: item.categoryName,
 itemStyle: {
 color: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'][index % 6]
 }
 })) : []
 }
 ]
 });
 }
 if (lineChartRef.value) {
 lineChart = echarts.init(lineChartRef.value, isDark ? 'dark' : 'light');
 const dates = [];
 const counts = [];
 if (Array.isArray(lineData)) {
 lineData.forEach(item => {
 dates.push(item.date);
 counts.push(item.count);
 });
 }
 lineChart.setOption({
 backgroundColor: bgColor,
 title: {
 text: '近7天趋势',
 left: 'center',
 textStyle: {
 color: textColor
 }
 },
 tooltip: {
 trigger: 'axis',
 formatter: (params) => {
   const p = params[0];
   return `${formatDate(p.axisValue)}<br/>${p.marker} ${p.seriesName} ${p.value}`;
 }
 },
 grid: {
 left: '3%',
 right: '4%',
 bottom: '3%',
 containLabel: true
 },
 xAxis: {
 type: 'category',
 boundaryGap: false,
 data: dates,
 axisLabel: {
 color: textColor,
 formatter: (val) => formatDate(val)
 },
 axisLine: {
 lineStyle: {
 color: lineColor
 }
 }
 },
 yAxis: {
 type: 'value',
 axisLabel: {
 color: textColor
 },
 axisLine: {
 lineStyle: {
 color: lineColor
 }
 },
 splitLine: {
 lineStyle: { color: lineColor }
 }
 },
 series: [
 {
 name: '笔记数',
 type: 'line',
 smooth: true,
 data: counts,
 areaStyle: {
 color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
 { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
 { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
 ])
 },
 lineStyle: {
 color: '#3b82f6',
 width: 3
 },
 itemStyle: {
 color: '#3b82f6'
 }
 }
 ]
 });
 }
 if (barChartRef.value) {
 barChart = echarts.init(barChartRef.value, isDark ? 'dark' : 'light');
 const names = [];
 const counts = [];
 if (Array.isArray(barData)) {
 barData.forEach(item => {
 names.push(item.categoryName);
 counts.push(item.count);
 });
 }
 barChart.setOption({
 backgroundColor: bgColor,
 title: {
 text: '回收站分类统计',
 left: 'center',
 textStyle: {
 color: textColor
 }
 },
 tooltip: {
 trigger: 'axis',
 axisPointer: {
 type: 'shadow'
 }
 },
 grid: {
 left: '3%',
 right: '4%',
 bottom: '3%',
 containLabel: true
 },
 xAxis: {
 type: 'category',
 data: names,
 axisLabel: {
 color: textColor
 },
 axisLine: {
 lineStyle: {
 color: lineColor
 }
 }
 },
 yAxis: {
 type: 'value',
 axisLabel: {
 color: textColor
 },
 axisLine: {
 lineStyle: {
 color: lineColor
 }
 },
 splitLine: {
 lineStyle: { color: lineColor }
 }
 },
 series: [
 {
 name: '数量',
 type: 'bar',
 data: counts,
 barWidth: '50%',
 itemStyle: {
 color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
 { offset: 0, color: '#ef4444' },
 { offset: 1, color: '#f87171' }
 ]),
 borderRadius: [4, 4, 0, 0]
 }
 }
 ]
 });
 }
 }
 catch (error) {
 console.error('初始化图表失败:', error);
 }
};
const handleResize = () => {
 pieChart && pieChart.resize();
 lineChart && lineChart.resize();
 barChart && barChart.resize();
};
onMounted(async () => {
 await fetchUserProfile();
 await loadStats();
 await initCharts();
 window.addEventListener('resize', handleResize);
});
onUnmounted(() => {
 window.removeEventListener('resize', handleResize);
 pieChart && pieChart.dispose();
 lineChart && lineChart.dispose();
 barChart && barChart.dispose();
});

watch(theme, () => {
 pieChart && pieChart.dispose();
 lineChart && lineChart.dispose();
 barChart && barChart.dispose();
 pieChart = null;
 lineChart = null;
 barChart = null;
 initCharts();
});
</script>

<template>
  <div class="data-analysis">
    <!-- 顶部区域：左侧Banner + 右侧快捷卡片 -->
    <ElRow :gutter="20" class="top-section">
      <!-- 左侧：问候语 + 轮播图 -->
      <ElCol :xs="24" :lg="16">
        <!-- 问候语区域 -->
        <div class="greeting-section">
          <div class="greeting-content">
            <div class="greeting-avatar">
              <img v-if="user?.avatar && user.avatar !== ''" :src="getAvatarUrl(user.avatar)" alt="avatar" @error="$event.target.style.display='none'" />
              <div v-if="!user?.avatar || user.avatar === ''" class="avatar-placeholder" :style="{ background: greeting.color }">
                <el-icon :size="32"><component :is="greeting.icon" /></el-icon>
              </div>
            </div>
            <div class="greeting-text">
              <h1 class="greeting-title">{{ greeting.text }}</h1>
              <p class="greeting-subtitle">欢迎回来，{{ user?.username || '创造者' }}！这是你的数据看板</p>
            </div>
          </div>
        </div>

        <!-- 轮播图区域 -->
        <ElCard class="carousel-card">
          <el-carousel height="140px" indicator-position="outside" :interval="4000">
            <el-carousel-item v-for="(item, index) in carouselItems" :key="index">
              <div class="carousel-content" :style="{ background: item.gradient }">
                <div class="carousel-text">
                  <h3 class="carousel-title">{{ item.title }}</h3>
                  <p class="carousel-desc">{{ item.desc }}</p>
                </div>
                <div class="carousel-icon-bg">
                  <el-icon :size="48" color="rgba(255,255,255,0.9)"><component :is="item.icon" /></el-icon>
                </div>
              </div>
            </el-carousel-item>
          </el-carousel>
        </ElCard>
      </ElCol>

      <!-- 右侧：快捷操作按钮 -->
      <ElCol :xs="24" :lg="8">
        <div class="quick-actions-panel">
          <div class="quick-actions-header">
            <el-icon :size="18"><Plus /></el-icon>
            <span>快捷操作</span>
          </div>
          <div class="quick-actions-grid">
            <div class="quick-action-btn" @click="$router.push('/notes/edit')">
              <div class="quick-action-icon icon-blue">
                <el-icon :size="24"><Document /></el-icon>
              </div>
              <span class="quick-action-label">新建笔记</span>
            </div>
            <div class="quick-action-btn" @click="$router.push('/todo-list')">
              <div class="quick-action-icon icon-purple">
                <el-icon :size="24"><List /></el-icon>
              </div>
              <span class="quick-action-label">待办事项</span>
            </div>
            <div class="quick-action-btn" @click="$router.push('/pomodoro')">
              <div class="quick-action-icon icon-green">
                <el-icon :size="24"><Timer /></el-icon>
              </div>
              <span class="quick-action-label">番茄钟</span>
            </div>
            <div class="quick-action-btn" @click="$router.push('/category-manage')">
              <div class="quick-action-icon icon-orange">
                <el-icon :size="24"><Folder /></el-icon>
              </div>
              <span class="quick-action-label">分类管理</span>
            </div>
          </div>
        </div>
      </ElCol>
    </ElRow>

    <ElRow :gutter="20" class="stats-row">
      <ElCol :xs="24" :sm="12" :md="6">
        <ElCard class="stat-card">
          <div class="stat-content">
            <div class="stat-icon icon-blue">
              <el-icon :size="28"><Document /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ stats.totalNotes }}</span>
              <span class="stat-label">总笔记数</span>
            </div>
          </div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :sm="12" :md="6">
        <ElCard class="stat-card">
          <div class="stat-content">
            <div class="stat-icon icon-orange">
              <el-icon :size="28"><Folder /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ stats.totalCategories }}</span>
              <span class="stat-label">总分类数</span>
            </div>
          </div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :sm="12" :md="6">
        <ElCard class="stat-card">
          <div class="stat-content">
            <div class="stat-icon icon-purple">
              <el-icon :size="28"><List /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ stats.totalTodos }}</span>
              <span class="stat-label">总待办数</span>
            </div>
          </div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :sm="12" :md="6">
        <ElCard class="stat-card">
          <div class="stat-content">
            <div class="stat-icon icon-green">
              <el-icon :size="28"><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <span class="stat-value">{{ stats.completedTodos }}</span>
              <span class="stat-label">完成待办数</span>
            </div>
          </div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="20" class="charts-row">
      <ElCol :xs="24" :lg="8">
        <ElCard class="chart-card">
          <div ref="pieChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="chart-card">
          <div ref="lineChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="chart-card">
          <div ref="barChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>

<style scoped>
.data-analysis {
  padding: 0 0 24px 0;
}

/* 问候语样式 - 适配暗色模式 */
.greeting-section {
  margin-bottom: 16px;
}

.greeting-content {
  position: relative;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 22px 24px;
  overflow: hidden;
  background:
    radial-gradient(circle at 8% 20%, rgba(59, 130, 246, 0.14), transparent 28%),
    linear-gradient(135deg, color-mix(in srgb, var(--card-bg) 92%, transparent), color-mix(in srgb, var(--card-bg) 72%, transparent)),
    var(--card-bg);
  border-radius: 18px;
  border: 1px solid var(--border-color);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.greeting-content::after {
  content: '';
  position: absolute;
  right: -46px;
  top: -60px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(6, 182, 212, 0.05));
  pointer-events: none;
}

.greeting-avatar {
  position: relative;
  z-index: 1;
  width: 58px;
  height: 58px;
  padding: 3px;
  border-radius: 18px;
  overflow: hidden;
  flex-shrink: 0;
  background: linear-gradient(135deg, #60a5fa, #a78bfa);
  box-shadow: 0 10px 24px rgba(59, 130, 246, 0.22);
}

.greeting-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 15px;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.greeting-text {
  position: relative;
  z-index: 1;
  flex: 1;
}

.greeting-title {
  margin: 0 0 6px 0;
  font-size: 23px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.greeting-subtitle {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
}

/* 轮播图样式 - 磨砂玻璃质感（适配暗色模式） */
.carousel-card {
  margin-bottom: 18px;
  border: 0;
  border-radius: 20px;
  overflow: hidden;
  background: transparent;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.carousel-card :deep(.el-card__body) {
  padding: 0;
}

:deep(.el-carousel) {
  border-radius: 20px;
  overflow: hidden;
}

:deep(.el-carousel__container) {
  border-radius: 20px;
}

:deep(.el-carousel__item) {
  border-radius: 20px;
}

/* 胶囊状指示点 */
:deep(.el-carousel__indicators) {
  bottom: 12px;
}

:deep(.el-carousel__indicator) {
  padding: 0 3px;
}

:deep(.el-carousel__button) {
  width: 16px;
  height: 4px;
  border-radius: 2px;
  background-color: rgba(255, 255, 255, 0.35);
  transition: all 0.3s ease;
}

:deep(.el-carousel__indicator.is-active .el-carousel__button) {
  width: 28px;
  background-color: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
}

.carousel-content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 24px 32px;
  border-radius: 20px;
  overflow: hidden;
  /* 低饱和度微渐变背景 */
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
    linear-gradient(225deg, rgba(255, 255, 255, 0.05) 0%, transparent 40%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 4px 24px rgba(0, 0, 0, 0.06);
}

/* 微弱颗粒感纹理 */
.carousel-content::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
  opacity: 0.03;
  pointer-events: none;
}

.carousel-text {
  position: relative;
  z-index: 1;
  flex: 1;
}

.carousel-title {
  margin: 0 0 10px 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.carousel-desc {
  margin: 0;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.6;
  max-width: 280px;
}

/* 图标区域 - 放大并添加发光阴影 */
.carousel-icon-bg {
  position: relative;
  z-index: 1;
  width: 80px;
  height: 80px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.carousel-content:hover .carousel-icon-bg {
  transform: translateY(-2px) scale(1.02);
  box-shadow:
    0 12px 40px rgba(0, 0, 0, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.25);
}

/* 图标发光效果 */
.carousel-icon-bg .el-icon {
  filter: drop-shadow(0 0 12px rgba(255, 255, 255, 0.4));
}

/* 顶部区域布局 */
.top-section {
  margin-bottom: 20px;
}

/* 快捷操作面板样式 */
.quick-actions-panel {
  height: 100%;
  min-height: 200px;
  padding: 20px;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--card-bg) 92%, transparent), color-mix(in srgb, var(--card-bg) 72%, transparent)),
    var(--card-bg);
  border-radius: 18px;
  border: 1px solid var(--border-color);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.quick-actions-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.quick-actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.quick-action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px 12px;
  background: var(--bg-item);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.quick-action-btn:hover {
  background: var(--bg-item-hover);
  border-color: var(--border-color-hover);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.quick-action-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.quick-action-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
}

.stats-row {
  margin-bottom: 18px;
  row-gap: 18px;
}

.stat-card {
  position: relative;
  overflow: hidden;
  height: 100%;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  background: var(--card-bg);
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  border-color: rgba(59, 130, 246, 0.28);
  box-shadow: 0 18px 36px rgba(15, 23, 42, 0.13);
}

.stat-card::after {
  content: '';
  position: absolute;
  right: -24px;
  top: -24px;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.08);
}

.stat-card :deep(.el-card__body) {
  position: relative;
  z-index: 1;
  padding: 18px;
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 0;
}

.stat-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.icon-blue {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.16), rgba(96, 165, 250, 0.08));
  color: #3b82f6;
}

.icon-orange {
  background: linear-gradient(135deg, rgba(249, 115, 22, 0.16), rgba(251, 146, 60, 0.08));
  color: #f97316;
}

.icon-purple {
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.16), rgba(167, 139, 250, 0.08));
  color: #8b5cf6;
}

.icon-green {
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.16), rgba(74, 222, 128, 0.08));
  color: #22c55e;
}

.stat-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--text-primary);
  line-height: 1;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.charts-row {
  margin-top: 20px;
}

.chart-card {
  height: 350px;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  overflow: hidden;
  background: var(--card-bg);
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
}

.chart-card :deep(.el-card__body) {
  height: 100%;
  padding: 18px;
}

.chart-container {
  width: 100%;
  height: 100%;
  min-height: 280px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .greeting-content {
    padding: 16px 18px;
    gap: 14px;
  }

  .greeting-avatar {
    width: 48px;
    height: 48px;
  }

  .greeting-title {
    font-size: 18px;
  }

  .greeting-subtitle {
    font-size: 12px;
  }

  .carousel-content {
    padding: 16px 20px;
  }

  .carousel-title {
    font-size: 18px;
  }

  .carousel-desc {
    font-size: 12px;
    max-width: 200px;
  }

  .carousel-icon-bg {
    width: 56px;
    height: 56px;
  }

  .quick-actions-panel {
    min-height: auto;
    padding: 16px;
    margin-top: 16px;
  }

  .quick-actions-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }

  .quick-action-btn {
    padding: 12px 8px;
  }

  .quick-action-icon {
    width: 36px;
    height: 36px;
  }

  .quick-action-label {
    font-size: 11px;
  }

  .stat-card :deep(.el-card__body) {
    padding: 14px;
  }

  .stat-content {
    gap: 12px;
  }

  .stat-icon {
    width: 44px;
    height: 44px;
  }

  .stat-value {
    font-size: 22px;
  }

  .chart-card {
    height: 280px;
    margin-bottom: 16px;
  }

  .chart-container {
    min-height: 220px;
  }
}

@media (max-width: 480px) {
  .quick-actions-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .carousel-content {
    flex-direction: column;
    text-align: center;
    padding: 20px;
  }

  .carousel-icon-bg {
    order: -1;
    margin-bottom: 12px;
  }

  .carousel-desc {
    max-width: 100%;
  }
}
</style>