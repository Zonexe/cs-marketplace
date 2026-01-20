<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const user = ref(null)
const stats = ref({ spent: 0, earned: 0 })
const isEditing = ref(false)
const newUsername = ref('')
const newPassword = ref('')
const error = ref('')

const fetchProfile = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/auth/profile', {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    // Правильно распределяем данные из нового формата ответа бэкенда
    user.value = response.data.user
    stats.value = response.data.stats
    newUsername.value = response.data.user.username
  } catch (err) {
    console.error('Ошибка загрузки профиля', err)
  }
}

const updateProfile = async () => {
  try {
    error.value = ''
    const response = await axios.patch(
      'http://localhost:3000/api/auth/update',
      { newUsername: newUsername.value, newPassword: newPassword.value },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    auth.username = response.data.user.username
    localStorage.setItem('username', response.data.user.username)
    user.value.username = response.data.user.username
    isEditing.value = false
    newPassword.value = ''
    alert('Профиль обновлен!')
  } catch (err) {
    error.value = err.response?.data?.error || 'Ошибка обновления'
  }
}

onMounted(fetchProfile)
</script>

<template>
  <div class="profile-page">
    <!-- ВАЖНО: v-if="user" не даст коду ниже выполниться, пока user не загрузится -->
    <div v-if="user" class="profile-container">
      <h1>Личный кабинет</h1>

      <div class="stats-grid">
        <div class="stat-card spent">
          <span class="stat-label">Потрачено</span>
          <span class="stat-value">{{ stats.spent }} ₽</span>
        </div>
        <div class="stat-card earned">
          <span class="stat-label">Заработано</span>
          <span class="stat-value">{{ stats.earned }} ₽</span>
        </div>
        <div class="stat-card count">
          <span class="stat-label">Ваших услуг</span>
          <!-- Используем знак ? для безопасности -->
          <span class="stat-value">{{ user?.Services?.length || 0 }}</span>
        </div>
      </div>

      <div v-if="!isEditing" class="profile-card">
        <div class="avatar-circle">{{ user.username[0].toUpperCase() }}</div>
        <p><strong>Никнейм:</strong> {{ user.username }}</p>
        <p><strong>Email:</strong> {{ user.email }}</p>
        <button @click="isEditing = true">Редактировать профиль</button>
      </div>

      <div v-else class="profile-card">
        <h3>Редактирование</h3>
        <input v-model="newUsername" type="text" placeholder="Новый никнейм" />
        <input v-model="newPassword" type="password" placeholder="Новый пароль" />
        <button @click="updateProfile">Сохранить</button>
        <button @click="isEditing = false" class="cancel-btn">Отмена</button>
        <p v-if="error" class="error">{{ error }}</p>
      </div>
    </div>

    <!-- Пока данные грузятся, показываем это -->
    <div v-else class="loading">
      <p>Загрузка данных профиля...</p>
    </div>
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}
.profile-card {
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 12px;
  background: white;
}
.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 15px;
  margin-bottom: 25px;
}
.stat-card {
  padding: 15px;
  background: white;
  border-radius: 10px;
  border: 1px solid #eee;
  text-align: center;
}
.stat-label {
  display: block;
  font-size: 12px;
  color: #888;
  text-transform: uppercase;
}
.stat-value {
  font-size: 20px;
  font-weight: bold;
}
.spent .stat-value {
  color: #e74c3c;
}
.earned .stat-value {
  color: #27ae60;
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
input {
  width: 100%;
  padding: 10px;
  margin-top: 10px;
  box-sizing: border-box;
}
.error {
  color: red;
}
</style>
