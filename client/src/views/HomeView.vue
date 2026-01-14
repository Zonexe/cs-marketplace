<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useServiceActions } from '../composables/useServiceActions'

const auth = useAuthStore()
const services = ref([])
const { editPrice, deleteService } = useServiceActions()

// 1. Загрузка всех услуг
const getServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/services')
    services.value = response.data
  } catch (error) {
    console.error('Ошибка при получении услуг:', error)
  }
}

// 2. Обертка для удаления
const handleDelete = async (id) => {
  services.value = await deleteService(id, services)
}

// 3. Функция покупки (ЭТОГО НЕ ХВАТАЛО)
const buyService = async (serviceId) => {
  if (!confirm('Вы действительно хотите приобрести эту услугу?')) return

  try {
    const response = await axios.post(
      'http://localhost:3000/api/orders',
      { serviceId },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )

    alert(`Заказ #${response.data.id} успешно оформлен!`)
  } catch (error) {
    console.error(error)
    alert(error.response?.data?.error || 'Ошибка при покупке')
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
          <p class="seller">Продавец: {{ item.User?.username || 'Неизвестен' }}</p>
        </div>

        <div class="actions">
          <!-- СЛУЧАЙ 1: Если я владелец — вижу кнопки управления -->
          <template v-if="auth.token && auth.userId == item.userId">
            <button @click="editPrice(item)" class="edit-btn">Изменить цену</button>
            <button @click="handleDelete(item.id)" class="delete-btn">Удалить</button>
          </template>

          <!-- СЛУЧАЙ 2: Если я залогинен и это НЕ мой товар — вижу кнопку КУПИТЬ -->
          <button v-else-if="auth.token" @click="buyService(item.id)" class="buy-btn">
            Купить
          </button>

          <!-- СЛУЧАЙ 3: Если я гость — просто текст или ничего -->
          <span v-else class="login-hint">Войдите, чтобы купить</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}
.card {
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}

.actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

/* Стили для кнопок */
.edit-btn {
  background-color: #3498db;
  color: white;
}
.delete-btn {
  background-color: #e74c3c;
  color: white;
}
.buy-btn {
  background-color: #27ae60;
  color: white;
} /* Зеленая кнопка покупки */

.edit-btn,
.delete-btn,
.buy-btn {
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
}

.edit-btn:hover,
.delete-btn:hover,
.buy-btn:hover {
  opacity: 0.8;
}

.seller {
  color: #7f8c8d;
  font-size: 0.9rem;
}
.login-hint {
  color: #95a5a6;
  font-style: italic;
  font-size: 0.9rem;
}
</style>
