<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const user = ref(null)

const stats = ref({
  spent: 0,
  earned: 0,
  rating: '0.0',
  reviewsCount: 0,
})

const isEditing = ref(false)
const newUsername = ref('')
const newPassword = ref('')
const error = ref('')

const fetchProfile = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/auth/profile', {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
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
    <div v-if="user" class="profile-container">
      <h1>Личный кабинет</h1>

      <!-- СЕТКА СТАТИСТИКИ (Теперь 5 элементов) -->
      <div class="stats-grid">
        <!-- Баланс выделим цветом, так как это главное -->
        <div class="stat-card balance-highlight">
          <span class="stat-label">Ваш баланс</span>
          <span class="stat-value">{{ user.balance }} ₽</span>
        </div>

        <div class="stat-card rating">
          <span class="stat-label">Рейтинг</span>
          <span class="stat-value">⭐ {{ stats.rating }}</span>
        </div>

        <div class="stat-card spent">
          <span class="stat-label">Потрачено</span>
          <span class="stat-value">{{ stats.spent }} ₽</span>
        </div>

        <div class="stat-card earned">
          <span class="stat-label">Заработано</span>
          <span class="stat-value">{{ stats.earned }} ₽</span>
        </div>

        <div class="stat-card count">
          <span class="stat-label">Объявлений</span>
          <span class="stat-value">{{ user.Services?.length || 0 }}</span>
        </div>
      </div>

      <!-- КАРТОЧКА ПРОФИЛЯ -->
      <div v-if="!isEditing" class="profile-card">
        <div class="avatar-circle">{{ user.username[0].toUpperCase() }}</div>
        <div class="user-info">
          <p><strong>Никнейм:</strong> {{ user.username }}</p>
          <p><strong>Email:</strong> {{ user.email }}</p>
        </div>
        <button @click="isEditing = true" class="edit-mode-btn">Редактировать профиль</button>
      </div>

      <!-- ФОРМА РЕДАКТИРОВАНИЯ -->
      <div v-else class="profile-card editing">
        <h3>Настройки профиля</h3>
        <div class="input-group">
          <label>Новый никнейм:</label>
          <input v-model="newUsername" type="text" />
        </div>
        <div class="input-group">
          <label>Новый пароль:</label>
          <input
            v-model="newPassword"
            type="password"
            placeholder="Оставьте пустым, чтобы не менять"
          />
        </div>
        <div class="edit-actions">
          <button @click="updateProfile" class="save-btn">Сохранить изменения</button>
          <button @click="isEditing = false" class="cancel-btn">Отмена</button>
        </div>
        <p v-if="error" class="error">{{ error }}</p>
      </div>
    </div>

    <div v-else class="loading">
      <div class="spinner"></div>
      <p>Загрузка данных профиля...</p>
    </div>
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

/* Обновленная сетка для 5 элементов */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(
    auto-fit,
    minmax(160px, 1fr)
  ); /* Автоматически подстраивает колонки */
  gap: 15px;
  margin: 25px 0;
}

.stat-card {
  padding: 15px;
  border-radius: 12px;
  text-align: center;
  background: white;
  border: 1px solid #eee;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.02);
}

/* Выделение баланса */
.balance-highlight {
  background: #ebfaf0;
  border-color: #27ae60;
}
.balance-highlight .stat-value {
  color: #27ae60;
  font-size: 1.4rem;
}

.stat-label {
  display: block;
  font-size: 0.7rem;
  color: #7f8c8d;
  margin-bottom: 5px;
  text-transform: uppercase;
  font-weight: bold;
}
.stat-value {
  font-size: 1.1rem;
  font-weight: bold;
  color: #2c3e50;
}

.spent .stat-value {
  color: #e74c3c;
}
.earned .stat-value {
  color: #27ae60;
}
.rating .stat-value {
  color: #f1c40f;
}

/* Стили карточки профиля */
.profile-card {
  background: white;
  padding: 30px;
  border-radius: 16px;
  border: 1px solid #eee;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.avatar-circle {
  width: 80px;
  height: 80px;
  background: #42b983;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  margin-bottom: 20px;
  font-weight: bold;
}

.edit-mode-btn {
  background: #f8f9fa;
  color: #2c3e50;
  border: 1px solid #ddd;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  margin-top: 20px;
}

.input-group {
  width: 100%;
  text-align: left;
  margin-bottom: 15px;
}
.input-group label {
  display: block;
  margin-bottom: 5px;
  font-size: 0.9rem;
  color: #666;
}
input {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
}

.edit-actions {
  display: flex;
  gap: 10px;
  width: 100%;
  margin-top: 10px;
}
.save-btn {
  flex: 2;
  background: #42b983;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}
.cancel-btn {
  flex: 1;
  background: #95a5a6;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
}

.error {
  color: #e74c3c;
  margin-top: 15px;
}
</style>

<style scoped>
/* ПРАВКА ТУТ: меняем на 4 колонки, либо 2х2 для мобилок */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr); /* 4 колонки в ряд */
  gap: 15px;
  margin: 25px 0;
}

@media (max-width: 600px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr; /* 2 колонки на мобилках */
  }
}

.stat-card {
  padding: 15px; /* Чуть меньше паддинг, чтобы влезло в 4 колонки */
  border-radius: 12px;
  text-align: center;
  background: #f8f9fa;
  border: 1px solid #eee;
}

.stat-label {
  display: block;
  font-size: 0.7rem;
  color: #7f8c8d;
  margin-bottom: 5px;
  text-transform: uppercase;
}
.stat-value {
  font-size: 1.1rem;
  font-weight: bold;
  color: #2c3e50;
}

.spent .stat-value {
  color: #e74c3c;
}
.earned .stat-value {
  color: #27ae60;
}
.rating .stat-value {
  color: #f1c40f;
}

/* ... остальные стили из твоего кода ... */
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
