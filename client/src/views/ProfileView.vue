<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const user = ref(null) // Здесь будут лежать данные из базы

// Переменные для редактирования
const isEditing = ref(false)
const newUsername = ref('')
const newPassword = ref('')
const error = ref('')

// 1. Получение данных профиля
const fetchProfile = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/auth/profile', {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    user.value = response.data
    newUsername.value = response.data.username // Сразу подставляем текущий ник в поле ввода
  } catch (err) {
    console.error('Ошибка загрузки профиля', err)
  }
}

// 2. Функция обновления профиля
const updateProfile = async () => {
  try {
    error.value = ''

    // 1. Отправляем запрос на сервер
    const response = await axios.patch(
      'http://localhost:3000/api/auth/update',
      {
        newUsername: newUsername.value,
        newPassword: newPassword.value,
      },
      {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
      },
    )

    // 2. Если всё успешно, обновляем данные в Pinia (мозг приложения)
    auth.username = response.data.user.username

    // 3. Обновляем имя в localStorage (память браузера),
    // чтобы при перезагрузке страницы ник не стал старым
    localStorage.setItem('username', response.data.user.username)

    // 4. Обновляем данные на текущей странице (чтобы текст изменился)
    user.value.username = response.data.user.username

    // 5. Выходим из режима редактирования и чистим поле пароля
    isEditing.value = false
    newPassword.value = ''

    alert('Профиль успешно обновлен!')
  } catch (err) {
    // Выводим ошибку от сервера (например, если ник занят)
    error.value = err.response?.data?.error || 'Ошибка при обновлении'
  }
}

onMounted(fetchProfile)
</script>

<template>
  <div class="profile-page" v-if="user">
    <h1>Личный кабинет</h1>

    <!-- Режим ПРОСМОТРА -->
    <div v-if="!isEditing" class="profile-card">
      <div class="avatar-circle">{{ user.username[0] }}</div>
      <p><strong>Никнейм:</strong> {{ user.username }}</p>
      <p><strong>Email:</strong> {{ user.email }}</p>
      <button @click="isEditing = true">Редактировать профиль</button>
    </div>

    <!-- Режим РЕДАКТИРОВАНИЯ -->
    <div v-else class="profile-card">
      <h3>Редактирование</h3>

      <div class="input-group">
        <label>Новый никнейм:</label>
        <input v-model="newUsername" type="text" />
      </div>

      <div class="input-group">
        <label>Новый пароль (оставьте пустым, если не хотите менять):</label>
        <input v-model="newPassword" type="password" />
      </div>

      <button @click="updateProfile">Сохранить</button>
      <button @click="isEditing = false" class="cancel-btn">Отмена</button>

      <p v-if="error" class="error">{{ error }}</p>
    </div>
  </div>
  <div v-else>Загрузка...</div>
</template>

<style scoped>
.profile-page {
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
}
.profile-card {
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 10px;
  background: white;
}
.avatar-circle {
  width: 60px;
  height: 60px;
  background: #42b983;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-bottom: 15px;
}
.input-group {
  margin-bottom: 15px;
}
input {
  width: 100%;
  padding: 8px;
  margin-top: 5px;
  box-sizing: border-box;
}
button {
  width: 100%;
  padding: 10px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  margin-top: 10px;
}
.cancel-btn {
  background: #95a5a6;
}
.error {
  color: red;
  margin-top: 10px;
}
</style>
