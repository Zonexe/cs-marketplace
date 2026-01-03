<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useServiceActions } from '../composables/useServiceActions' // 1. Импортируем нашу общую логику

const auth = useAuthStore()
const services = ref([])

// 2. Достаем функции из нашего "композабла"
const { editPrice, deleteService } = useServiceActions()

// Получение списка всех услуг (оставляем здесь, так как это уникально для этой страницы)
const getServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/services')
    services.value = response.data
  } catch (error) {
    console.error('Ошибка при получении услуг:', error)
  }
}

// 3. Создаем небольшую обертку для удаления, чтобы передать наш список услуг
const handleDelete = async (id) => {
  // Вызываем функцию из файла и передаем ей массив, чтобы она его обновила после удаления
  await deleteService(id, services)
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

        <div class="actions" v-if="auth.userId == item.userId">
          <!-- Функция editPrice теперь берется из внешнего файла -->
          <button @click="editPrice(item)" class="edit-btn">
            Изменить цену
          </button>
          
          <!-- Используем нашу обертку handleDelete -->
          <button @click="handleDelete(item.id)" class="delete-btn">
            Удалить
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Стили оставляем без изменений, они отличные */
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
  transition: transform 0.2s;
}
.card:hover {
  transform: translateY(-2px);
}
.card-content h3 {
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 1.2rem;
}
.seller {
  font-size: 0.9rem;
  color: #7f8c8d;
  margin: 5px 0 0 0;
}
.actions {
  display: flex;
  gap: 10px;
}
.delete-btn, .edit-btn {
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
  transition: opacity 0.2s;
}
.delete-btn { background-color: #ff4d4d; color: white; }
.edit-btn { background-color: #3498db; color: white; }
.delete-btn:hover, .edit-btn:hover { opacity: 0.8; }

@media (max-width: 600px) {
  .card { flex-direction: column; align-items: flex-start; gap: 15px; }
  .actions { width: 100%; justify-content: space-between; }
}
</style>