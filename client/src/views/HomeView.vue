<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const services = ref([])

// Получение списка всех услуг
const getServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/services')
    services.value = response.data
  } catch (error) {
    console.error('Ошибка при получении услуг:', error)
  }
}

// Функция удаления услуги
const deleteService = async (serviceId) => {
  if (!confirm('Вы точно хотите удалить эту услугу?')) return

  try {
    await axios.delete(`http://localhost:3000/api/services/${serviceId}`, {
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
    })

    // Обновляем список локально, чтобы не запрашивать всё заново
    services.value = services.value.filter((s) => s.id !== serviceId)
    alert('Услуга удалена')
  } catch (error) {
    console.error('Ошибка при удалении:', error)
    alert('Не удалось удалить: ' + (error.response?.data?.error || 'Ошибка сервера'))
  }
}

onMounted(getServices)
</script>

<template>
  <div class="home">
    <h1>Витрина услуг</h1>

    <div class="list">
      <div v-for="item in services" :key="item.id" class="card">
        <div class="card-content">
          <h3>{{ item.title }}</h3>
          <p>
            Цена: <strong>{{ item.price }} руб.</strong>
          </p>
          <p>Продавец: {{ item.User?.username || 'Неизвестен' }}</p>
        </div>

        <!-- Кнопка только для владельца -->
        <button
          v-if="auth.userId == item.userId"
          @click="deleteService(item.id)"
          class="delete-btn"
        >
          Удалить
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 800px;
  margin: 0 auto;
}

.card {
  border: 1px solid #ddd;
  padding: 15px;
  margin: 10px 0;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.card-content h3 {
  margin: 0 0 5px 0;
  color: #2c3e50;
}

.delete-btn {
  background-color: #ff4d4d;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background 0.2s;
}

.delete-btn:hover {
  background-color: #cc0000;
}
</style>
