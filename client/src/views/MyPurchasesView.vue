<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const purchases = ref([])
const loading = ref(true)

const fetchPurchases = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/my-purchases', {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
    purchases.value = response.data
  } catch (error) {
    console.error("Ошибка при загрузке покупок:", error)
  } finally {
    loading.value = false
  }
}

// Функция для красивого вывода даты покупки
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(fetchPurchases)
</script>

<template>
  <div class="purchases-container">
    <h1>🛒 Мои покупки</h1>
    
    <div v-if="loading" class="status-msg">Загрузка ваших заказов...</div>

    <div v-else-if="purchases.length === 0" class="status-msg">
      <p>Вы еще ничего не купили.</p>
      <RouterLink to="/" class="go-shop-btn">Перейти к покупкам</RouterLink>
    </div>

    <div class="list" v-else>
      <div v-for="item in purchases" :key="item.id" class="purchase-card">
        <div class="purchase-info">
          <!-- Достаем название из вложенного объекта Service -->
          <h3>{{ item.Service?.title || 'Услуга удалена' }}</h3>
          
          <p class="purchase-meta">
            Дата: <span>{{ formatDate(item.createdAt) }}</span>
          </p>
          
          <p class="seller-info">
            <!-- Достаем ник продавца из Service -> User -->
            Продавец: <strong>{{ item.Service?.User?.username || 'Неизвестен' }}</strong>
          </p>
        </div>

        <div class="purchase-price-block">
          <div class="price">{{ item.totalPrice }} руб.</div>
          <div class="status-badge">{{ item.status === 'paid' ? 'Оплачено' : item.status }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.purchases-container {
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
  font-size: 1.2rem;
  color: #7f8c8d;
  margin-top: 50px;
}

.purchase-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 15px;
  border: 1px solid #eee;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.purchase-info h3 {
  margin: 0 0 10px 0;
  color: #2c3e50;
}

.purchase-meta, .seller-info {
  margin: 5px 0;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.purchase-price-block {
  text-align: right;
}

.price {
  font-size: 1.3rem;
  font-weight: bold;
  color: #27ae60;
  margin-bottom: 8px;
}

.status-badge {
  display: inline-block;
  padding: 4px 10px;
  background: #e8f5e9;
  color: #2e7d32;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: uppercase;
}

.go-shop-btn {
  display: inline-block;
  margin-top: 20px;
  padding: 10px 20px;
  background: #3498db;
  color: white;
  text-decoration: none;
  border-radius: 8px;
}
</style>