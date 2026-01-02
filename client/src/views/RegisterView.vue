<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'

const router = useRouter()
const username = ref('')
const email = ref('')
const password = ref('')
const error = ref('')

const handleRegister = async () => {
  try {
    await axios.post('http://localhost:3000/api/users', {
      username: username.value,
      email: email.value,
      password: password.value,
    })
    alert('Регистрация успешна! Теперь войдите.')
    router.push('/login')
  } catch (err) {
    error.value = err.response?.data?.error || 'Ошибка при регистрации'
  }
}
</script>

<template>
  <div class="auth-container">
    <h2>Регистрация</h2>
    <form @submit.prevent="handleRegister">
      <input v-model="username" type="text" placeholder="Никнейм" required />
      <input v-model="email" type="email" placeholder="Email" required />
      <input v-model="password" type="password" placeholder="Пароль" required />
      <button type="submit">Создать аккаунт</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.auth-container {
  max-width: 300px;
  margin: 50px auto;
}
input {
  display: block;
  width: 100%;
  margin-bottom: 10px;
  padding: 8px;
}
button {
  width: 100%;
  padding: 10px;
  background: #42b983;
  color: white;
  border: none;
  cursor: pointer;
}
.error {
  color: red;
}
</style>
