<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const title = ref('')
const price = ref('')
const error = ref('')

const handleAddService = async () => {
  try {
    // ВАЖНО: Мы отправляем токен в заголовках, чтобы бэкенд нас узнал
    await axios.post(
      'http://localhost:3000/api/services',
      {
        title: title.value,
        price: Number(price.value), // Превращаем строку в число
      },
      {
        headers: {
          Authorization: `Bearer ${auth.token}`, // Тот самый паспорт
        },
      },
    )

    alert('Услуга успешно добавлена!')
    router.push('/') // Возвращаемся на главную
  } catch (err) {
    error.value = err.response?.data?.error || 'Ошибка при добавлении'
  }
}
</script>

<template>
  <div class="add-service-container">
    <h2>Выставить услугу на продажу</h2>

    <form @submit.prevent="handleAddService">
      <div class="input-group">
        <label>Название (например: Буст до 2000 эло):</label>
        <input v-model="title" type="text" placeholder="Введите название..." required />
      </div>

      <div class="input-group">
        <label>Цена (руб):</label>
        <input v-model="price" type="number" placeholder="500" required />
      </div>

      <button type="submit">Опубликовать</button>
    </form>

    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.add-service-container {
  max-width: 400px;
  margin: 40px auto;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
}
.input-group {
  margin-bottom: 15px;
}
.input-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}
input {
  width: 100%;
  padding: 10px;
  box-sizing: border-box;
}
button {
  width: 100%;
  padding: 12px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}
button:hover {
  background: #2980b9;
}
.error {
  color: red;
  margin-top: 10px;
}
</style>
