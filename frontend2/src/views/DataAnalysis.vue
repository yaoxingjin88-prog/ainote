<script setup>import { ref, onMounted, onUnmounted, watch } from 'vue';
import { ElCard, ElStatistic, ElRow, ElCol, ElMessage } from 'element-plus';
import * as echarts from 'echarts';
import { useUserProfile } from '../composables/useUserProfile';
import { useTheme } from '../stores/theme';
import { getCategories } from '../api/category';
import { getTodos } from '../api/todo';
import { getPieAnalysis, getLineAnalysis, getBarAnalysis } from '../api/analysis';
const { user, fetchUserProfile } = useUserProfile();
const { theme } = useTheme();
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
 stats.value.totalNotes = 0;
 const pieData = await getPieAnalysis(user.id);
 if (Array.isArray(pieData)) {
 stats.value.totalNotes = pieData.reduce((sum, item) => sum + (item.count || 0), 0);
 }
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
    <h2>数据分析</h2>

    <ElRow :gutter="20" class="stats-row">
      <ElCol :span="6">
        <ElCard class="stat-card">
          <ElStatistic title="总笔记数" :value="stats.totalNotes" />
        </ElCard>
      </ElCol>
      <ElCol :span="6">
        <ElCard class="stat-card">
          <ElStatistic title="总分类数" :value="stats.totalCategories" />
        </ElCard>
      </ElCol>
      <ElCol :span="6">
        <ElCard class="stat-card">
          <ElStatistic title="总待办数" :value="stats.totalTodos" />
        </ElCard>
      </ElCol>
      <ElCol :span="6">
        <ElCard class="stat-card">
          <ElStatistic title="完成待办数" :value="stats.completedTodos" />
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="20" class="charts-row">
      <ElCol :span="8">
        <ElCard class="chart-card">
          <div ref="pieChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
      <ElCol :span="8">
        <ElCard class="chart-card">
          <div ref="lineChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
      <ElCol :span="8">
        <ElCard class="chart-card">
          <div ref="barChartRef" class="chart-container"></div>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>

<style scoped>
.data-analysis {
  padding: 0 0 20px 0;
}

h2 {
  margin: 0 0 20px 0;
  color: var(--text-primary);
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.charts-row {
  margin-top: 20px;
}

.chart-card {
  height: 350px;
}

.chart-container {
  width: 100%;
  height: 100%;
  min-height: 280px;
}
</style>