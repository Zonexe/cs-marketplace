<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

// Состояния
const step = ref(1) // 1 - ввод почты, 2 - пароль/регистрация
const isNewUser = ref(false)
const email = ref('')
const username = ref('')
const password = ref('')
const error = ref('')

// Шаг 1: Проверяем почту
const checkEmail = async () => {
  if (!email.value.includes('@')) {
    error.value = 'Введите корректный email'
    return
  }
  try {
    error.value = ''
    const response = await axios.post('http://localhost:3000/api/auth/check-email', {
      email: email.value,
    })
    isNewUser.value = !response.data.exists
    step.value = 2 // Переходим к следующему шагу
  } catch (err) {
    error.value = 'Ошибка сервера'
  }
}

// Шаг 2: Финальное действие (Логин или Регистрация)
const handleAuth = async () => {
  try {
    error.value = ''
    if (isNewUser.value) {
      // РЕГИСТРАЦИЯ
      await axios.post('http://localhost:3000/api/auth/register', {
        username: username.value,
        email: email.value,
        password: password.value,
      })
    }

    // ПОСЛЕ регистрации (или если юзер был) — ЛОГИН
    const response = await axios.post('http://localhost:3000/api/auth/login', {
      email: email.value,
      password: password.value,
    })

    auth.setAuth(response.data.token, response.data.username, response.data.id)
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.error || 'Неверный пароль или данные'
  }
}
</script>

<template>
  <div class="auth-box">
    <h2>
      {{ step === 1 ? 'Вход или регистрация' : isNewUser ? 'Создать аккаунт' : 'Введите пароль' }}
    </h2>

    <!-- ШАГ 1: Почта -->
    <div v-if="step === 1">
      <input v-model="email" type="email" placeholder="Ваша почта" @keyup.enter="checkEmail" />
      <button @click="checkEmail">Продолжить</button>
    </div>

    <!-- ШАГ 2: Пароль и Ник -->
    <div v-else>
      <p class="email-hint">Почта: {{ email }} <span @click="step = 1">(изменить)</span></p>

      <input v-if="isNewUser" v-model="username" type="text" placeholder="Придумайте никнейм" />
      <input v-model="password" type="password" placeholder="Пароль" @keyup.enter="handleAuth" />

      <button @click="handleAuth">
        {{ isNewUser ? 'Зарегистрироваться' : 'Войти' }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.auth-box {
  max-width: 350px;
  margin: 100px auto;
  padding: 30px;
  border: 1px solid #ddd;
  border-radius: 12px;
  text-align: center;
  background: white;
}
input {
  width: 100%;
  padding: 12px;
  margin-bottom: 15px;
  border: 1px solid #ccc;
  border-radius: 8px;
  box-sizing: border-box;
}
button {
  width: 100%;
  padding: 12px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}
.email-hint {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}
.email-hint span {
  color: #42b983;
  cursor: pointer;
  text-decoration: underline;
}
.error {
  color: #e74c3c;
  margin-top: 15px;
}
</style>
