<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useServiceActions } from '../composables/useServiceActions'

const auth = useAuthStore()
const myServices = ref([])

// Достаем общие функции из композабла
const { editPrice, deleteService } = useServiceActions()

const fetchMyServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/my-services', {
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
    })
    myServices.value = response.data
  } catch (error) {
    console.error('Ошибка при получении моих услуг:', error)
    if (error.response?.status === 401) {
      alert('Сессия истекла, пожалуйста, войдите снова')
    }
  }
}

// Обертка для удаления: передаем ID и наш локальный массив myServices
const handleDelete = async (id) => {
  // Мы передаем myServices, чтобы функция внутри composable смогла его обновить
  myServices.value = await deleteService(id, myServices)
}

onMounted(fetchMyServices)
</script>

<template>
  <div class="my-services-container">
    <h1>Мои объявления</h1>

    <div v-if="myServices.length === 0" class="empty-state">
      <p>У вас пока нет активных объявлений.</p>
      <RouterLink to="/add" class="btn-primary">Выставить первую услугу</RouterLink>
    </div>

    <div class="list" v-else>
      <div v-for="item in myServices" :key="item.id" class="card">
        <div class="info">
          <h3>{{ item.title }}</h3>
          <p class="price">{{ item.price }} руб.</p>
        </div>
        <div class="actions">
          <!-- ВАЖНО: вызываем handleDelete, а не deleteService напрямую -->
          <button @click="handleDelete(item.id)" class="delete-btn">Удалить</button>
          <button @click="editPrice(item)" class="edit-btn">Изменить цену</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Стили оставляем те же, они отличные */
.my-services-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}
.empty-state {
  text-align: center;
  margin-top: 50px;
}
.card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 12px;
  margin-bottom: 15px;
  background: white;
}
.price {
  font-weight: bold;
  color: #2c3e50;
}
.delete-btn {
  background: #ff4757;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}
.btn-primary {
  display: inline-block;
  background: #42b983;
  color: white;
  padding: 10px 20px;
  text-decoration: none;
  border-radius: 6px;
  margin-top: 10px;
}
.edit-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  margin-left: 10px;
}
.edit-btn:hover {
  background: #2980b9;
}
</style>
