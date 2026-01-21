<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const sales = ref([]) // Переименовал в sales для ясности
const loading = ref(true)

const fetchSales = async () => {
  try {
    // Убрал лишний пробел перед http
    const response = await axios.get('http://localhost:3000/api/orders/my-sales', {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    sales.value = response.data
  } catch (error) {
    console.error('Ошибка при загрузке продаж:', error)
  } finally {
    loading.value = false
  }
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(fetchSales)
</script>

<template>
  <div class="sales-container">
    <h1>💰 Мои продажи</h1>

    <div v-if="loading" class="status-msg">Загрузка ваших продаж...</div>

    <div v-else-if="sales.length === 0" class="status-msg">
      <p>У вас еще никто ничего не купил.</p>
      <RouterLink to="/my-services" class="go-shop-btn">Управлять услугами</RouterLink>
    </div>

    <div class="list" v-else>
      <div v-for="item in sales" :key="item.id" class="sale-card">
        <div class="sale-info">
          <!-- Название твоей услуги -->
          <h3>{{ item.Service?.title || 'Услуга удалена' }}</h3>

          <p class="sale-meta">
            Дата продажи: <span>{{ formatDate(item.createdAt) }}</span>
          </p>

          <p class="buyer-info">
            <!-- КТО КУПИЛ (используем связь buyer, которую прописали в бэкенде) -->
            Покупатель: <strong>{{ item.buyer?.username || 'Неизвестен' }}</strong>
          </p>
        </div>

        <!-- Внутри v-for для продаж -->
        <div class="sale-price-block">
          <div class="price">+{{ item.totalPrice }} руб.</div>

          <!-- Заменяем "Завершено" на динамический статус -->
          <div :class="['status-badge', item.status]">
            {{
              item.status === 'paid'
                ? 'Оплачено'
                : item.status === 'delivered'
                  ? 'Ожидает подтверждения'
                  : item.status === 'completed'
                    ? 'Выполнено'
                    : item.status
            }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Стили почти такие же, но я чуть подправил цвета для "Продаж" */
.sales-container {
  max-width: 800px;
  margin: 40px auto;
  padding: 20px;
}

h1 {
  margin-bottom: 30px;
  color: #2c3e50;
}

.status-msg {
  text-align: center;
  color: #7f8c8d;
  margin-top: 50px;
}

.sale-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 15px;
  border: 1px solid #eee;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.sale-info h3 {
  margin: 0 0 10px 0;
  color: #2c3e50;
}

.sale-meta,
.buyer-info {
  margin: 5px 0;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.sale-price-block {
  text-align: right;
}

.price {
  font-size: 1.3rem;
  font-weight: bold;
  color: #27ae60; /* Зеленый цвет прибыли */
  margin-bottom: 8px;
}

.status-badge {
  display: inline-block;
  padding: 4px 10px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: uppercase;
}

.go-shop-btn {
  display: inline-block;
  margin-top: 20px;
  padding: 10px 20px;
  background: #42b983;
  color: white;
  text-decoration: none;
  border-radius: 8px;
}
.status-badge.paid {
  background: #fff3e0;
  color: #ef6c00;
} /* Оранжевый */
.status-badge.delivered {
  background: #e3f2fd;
  color: #1976d2;
} /* Синий */
.status-badge.completed {
  background: #e8f5e9;
  color: #2e7d32;
} /* Зеленый */
</style>
