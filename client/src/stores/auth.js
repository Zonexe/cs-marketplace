import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  // 1. Везде используем userId (маленькая d)
  const token = ref(localStorage.getItem('token') || null)
  const username = ref(localStorage.getItem('username') || null)
  const userId = ref(localStorage.getItem('userId') || null) // здесь маленькая d

  const isLoggedIn = () => !!token.value

  function setAuth(newToken, newUsername, newUserId) {
    token.value = newToken
    username.value = newUsername
    userId.value = newUserId
    
    localStorage.setItem('token', newToken)
    localStorage.setItem('username', newUsername)
    // 2. Ключ в кавычках тоже должен быть 'userId'
    localStorage.setItem('userId', newUserId) 
  }

  function logout() {
    token.value = null
    username.value = null
    userId.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('userId') // 3. И здесь удаляем 'userId'
  }

  // 4. ОЧЕНЬ ВАЖНО: Добавь userId в return, иначе страницы его не увидят!
  return { token, username, userId, isLoggedIn, setAuth, logout }
})