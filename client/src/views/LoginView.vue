<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

// Данные формы
const email = ref('')
const password = ref('')
const error = ref('')

const handleLogin = async () => {
  try {
    const response = await axios.post('http://localhost:3000/api/login', {
      email: email.value,
      password: password.value
    })

    // Используем функцию из хранилища
    auth.setAuth(response.data.token, response.data.username,response.data.id)

    alert('Успешный вход!')
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.error || 'Ошибка при входе'
  }
}

</script>

<template>
  <div class="login-container">
    <h2>Вход в аккаунт</h2>
    
    <form @submit.prevent="handleLogin">
      <div class="input-group">
        <label>Email:</label>
        <input v-model="email" type="email" placeholder="ivan@example.com" required>
      </div>

      <div class="input-group">
        <label>Пароль:</label>
        <input v-model="password" type="password" placeholder="******" required>
      </div>

      <button type="submit">Войти</button>
    </form>

    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.login-container { max-width: 300px; margin: 50px auto; padding: 20px; border: 1px solid #ccc; border-radius: 8px; }
.input-group { margin-bottom: 15px; }
.input-group label { display: block; margin-bottom: 5px; }
.input-group input { width: 100%; padding: 8px; box-sizing: border-box; }
button { width: 100%; padding: 10px; background-color: #42b983; color: white; border: none; border-radius: 4px; cursor: pointer; }
.error { color: red; margin-top: 10px; font-size: 14px; }
</style>