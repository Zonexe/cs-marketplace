<script setup>
import { ref, onMounted } from 'vue' // Добавил onMounted для загрузки списка игр
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const title = ref('')
const price = ref('')
const selectedCategoryId = ref('') // Новое: сюда запишем ID выбранной игры
const categories = ref([]) // Новое: здесь будет список всех игр (CS2, Dota 2 и т.д.)
const error = ref('')

// 1. При открытии страницы загружаем список игр из бэкенда
onMounted(async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/categories')
    categories.value = response.data
  } catch (err) {
    console.error('Ошибка при загрузке категорий:', err)
    error.value = 'Не удалось загрузить список игр'
  }
})

const handleAddService = async () => {
  try {
    // Простейшая проверка: выбрал ли пользователь игру?
    if (!selectedCategoryId.value) {
      error.value = 'Пожалуйста, выберите игру'
      return
    }

    error.value = ''

    await axios.post(
      'http://localhost:3000/api/services',
      {
        title: title.value,
        price: Number(price.value),
        categoryId: selectedCategoryId.value, // ОТПРАВЛЯЕМ ID ВЫБРАННОЙ КАТЕГОРИИ
      },
      {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
      },
    )

    alert('Услуга успешно добавлена!')
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.error || 'Ошибка при добавлении'
  }
}
</script>

<template>
  <div class="add-service-container">
    <h2>Выставить услугу на продажу</h2>

    <form @submit.prevent="handleAddService">
      <!-- Название -->
      <div class="input-group">
        <label>Название услуги:</label>
        <input v-model="title" type="text" placeholder="Напр: Буст до 2000 эло" required />
      </div>

      <!-- ВЫБОР ИГРЫ (КАТЕГОРИИ) -->
      <div class="input-group">
        <label>Игра:</label>
        <select v-model="selectedCategoryId" required class="custom-select">
          <option value="" disabled selected>-- Выберите игру из списка --</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">
            {{ cat.name }}
          </option>
        </select>
      </div>

      <!-- Цена -->
      <div class="input-group">
        <label>Цена (руб):</label>
        <input v-model="price" type="number" placeholder="500" required />
      </div>

      <button type="submit" class="submit-btn">Опубликовать объявление</button>
    </form>

    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.add-service-container {
  max-width: 450px;
  margin: 40px auto;
  padding: 30px;
  border: 1px solid #ddd;
  border-radius: 12px;
  background-color: white;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
}

h2 {
  text-align: center;
  margin-bottom: 25px;
  color: #2c3e50;
}

.input-group {
  margin-bottom: 20px;
}

.input-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #34495e;
}

input,
.custom-select {
  width: 100%;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  box-sizing: border-box;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

input:focus,
.custom-select:focus {
  border-color: #3498db;
}

.custom-select {
  background-color: #fff;
  cursor: pointer;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  font-weight: bold;
  transition: background 0.3s;
}

.submit-btn:hover {
  background: #2980b9;
}

.error {
  color: #e74c3c;
  margin-top: 15px;
  text-align: center;
  font-weight: 500;
}
</style>
