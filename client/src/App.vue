<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from './stores/auth'
import { useRouter } from 'vue-router'
import { io } from 'socket.io-client'

const auth = useAuthStore()
const router = useRouter()
const socket = ref(null)

// --- ЛОГИКА УВЕДОМЛЕНИЙ ---
const hasNotifications = ref(false) // Флаг для красной точки в шапке
const unreadChatIds = ref([]) // Массив для хранения ID чатов с новыми сообщениями

onMounted(() => {
  // Если пользователь залогинен
  if (auth.token && auth.userId) {
    socket.value = io('http://localhost:3000')

    // 1. Представляемся серверу
    socket.value.emit('identify', auth.userId)

    // 2. Слушаем уведомления
    socket.value.on('new_notification', (data) => {
      console.log('Новое сообщение в чате:', data.chatId)

      // Добавляем ID чата в список непрочитанных (если его там нет)
      if (!unreadChatIds.value.includes(data.chatId)) {
        unreadChatIds.value.push(data.chatId)
      }

      // Зажигаем красную точку в шапке
      hasNotifications.value = true
    })
  }
})

// --- ЛОГИКА БОКОВОЙ ПАНЕЛИ ---
const isSidebarOpen = ref(false)
const chats = ref([])

const toggleSidebar = async () => {
  isSidebarOpen.value = !isSidebarOpen.value

  if (isSidebarOpen.value && auth.token) {
    // При открытии панели гасим общую точку в шапке
    hasNotifications.value = false

    try {
      const res = await axios.get('http://localhost:3000/api/chats', {
        headers: { Authorization: `Bearer ${auth.token}` },
      })
      chats.value = res.data
    } catch (e) {
      console.error('Ошибка загрузки чатов', e)
    }
  }
}

const openChat = (chatId) => {
  // При клике на чат удаляем его из списка уведомлений
  unreadChatIds.value = unreadChatIds.value.filter((id) => id !== chatId)
  isSidebarOpen.value = false
}

const onLogout = () => {
  if (socket.value) socket.value.disconnect()
  isSidebarOpen.value = false
  auth.logout()
  router.push('/auth')
}

onUnmounted(() => {
  if (socket.value) socket.value.disconnect()
})
</script>

<template>
  <header>
    <nav>
      <div class="nav-left">
        <!-- Кнопка сообщений с уведомлением -->
        <button v-if="auth.token" @click="toggleSidebar" class="msg-toggle-btn">
          <span class="icon">💬</span>
          <span v-if="hasNotifications" class="red-dot"></span>
        </button>

        <RouterLink to="/" class="logo">CS-Marketplace</RouterLink>
      </div>

      <div class="nav-right">
        <template v-if="auth.token">
          <div class="dropdown">
            <button class="dropdown-toggle">Мой маркет ▼</button>
            <div class="dropdown-menu">
              <RouterLink to="/my-services">📦 Мои услуги</RouterLink>
              <RouterLink to="/my-purchases">🛒 Мои покупки</RouterLink>
              <RouterLink to="/my-sales">💰 Мои продажи</RouterLink>
            </div>
          </div>

          <RouterLink to="/add" class="add-btn">Выставить услугу</RouterLink>

          <div class="dropdown">
            <button class="dropdown-toggle profile-toggle">{{ auth.username }} ▼</button>
            <div class="dropdown-menu">
              <RouterLink to="/profile">👤 Профиль</RouterLink>
              <hr />
              <button @click="onLogout" class="logout-link">Выйти</button>
            </div>
          </div>
        </template>
        <template v-else>
          <RouterLink to="/auth" class="auth-link">Вход / Регистрация</RouterLink>
        </template>
      </div>
    </nav>
  </header>

  <!-- SIDEBAR -->
  <div :class="['sidebar-overlay', { active: isSidebarOpen }]" @click="isSidebarOpen = false"></div>

  <aside :class="['sidebar', { open: isSidebarOpen }]">
    <div class="sidebar-header">
      <h3>Мои сообщения</h3>
      <button @click="isSidebarOpen = false" class="close-sidebar">✕</button>
    </div>

    <div class="sidebar-content">
      <div v-if="chats.length === 0" class="no-chats">У вас пока нет чатов</div>

      <RouterLink
        v-for="chat in chats"
        :key="chat.id"
        :to="`/chats/${chat.id}`"
        class="mini-chat-link"
        @click="openChat(chat.id)"
      >
        <div class="chat-avatar">
          {{
            (auth.userId == chat.buyerId
              ? chat.seller?.username
              : chat.buyer?.username)?.[0].toUpperCase()
          }}
        </div>

        <div class="chat-info">
          <span class="chat-name">
            {{ auth.userId == chat.buyerId ? chat.seller?.username : chat.buyer?.username }}
          </span>
          <span class="chat-service">{{ chat.Service?.title }}</span>
        </div>

        <!-- ТОЧКА ВНУТРИ СПИСКА (вынесена из chat-info для работы margin-left: auto) -->
        <span v-if="unreadChatIds.includes(chat.id)" class="unread-dot"></span>
      </RouterLink>
    </div>
  </aside>

  <main class="main-content">
    <RouterView />
  </main>
</template>

<style>
body {
  margin: 0;
  font-family: 'Segoe UI', sans-serif;
  background-color: #f4f7f6;
}

nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 40px;
  height: 75px;
  background: #2c3e50;
  color: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  position: relative;
  z-index: 1001;
}

.nav-left,
.nav-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #42b983;
  text-decoration: none;
}

/* КНОПКА СООБЩЕНИЙ */
.msg-toggle-btn {
  position: relative;
  background: #34495e;
  border: 1px solid #455d75;
  color: white;
  width: 45px;
  height: 45px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

.red-dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 10px;
  height: 10px;
  background-color: #ff4757;
  border-radius: 50%;
  border: 2px solid #2c3e50;
}

/* SIDEBAR */
.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1500;
  opacity: 0;
  visibility: hidden;
  transition: 0.3s;
}
.sidebar-overlay.active {
  opacity: 1;
  visibility: visible;
}

.sidebar {
  position: fixed;
  top: 0;
  left: -350px;
  width: 320px;
  height: 100%;
  background: white;
  z-index: 2000;
  transition: 0.4s;
  box-shadow: 5px 0 25px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
}
.sidebar.open {
  left: 0;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mini-chat-link {
  display: flex;
  align-items: center;
  padding: 12px;
  text-decoration: none;
  color: #2c3e50;
  border-radius: 10px;
  margin: 5px 10px;
  transition: 0.2s;
}
.mini-chat-link:hover {
  background: #f0f2f5;
}

.chat-avatar {
  width: 40px;
  height: 40px;
  background: #42b983;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  margin-right: 12px;
  flex-shrink: 0;
}

.chat-info {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.chat-name {
  font-weight: bold;
  font-size: 0.9rem;
}
.chat-service {
  font-size: 0.75rem;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* КРАСНАЯ ТОЧКА В СПИСКЕ */
.unread-dot {
  width: 10px;
  height: 10px;
  background-color: #ff4757;
  border-radius: 50%;
  margin-left: auto;
  flex-shrink: 0;
  box-shadow: 0 0 5px rgba(255, 71, 87, 0.5);
}

/* ОСТАЛЬНОЕ */
.add-btn {
  background: #f1c40f;
  color: #2c3e50 !important;
  padding: 10px 18px;
  border-radius: 6px;
  font-weight: bold;
  text-decoration: none;
}
.dropdown {
  position: relative;
  padding: 15px 0;
}
.dropdown-toggle {
  background: #34495e;
  border: 1px solid transparent;
  color: white;
  padding: 10px 18px;
  border-radius: 6px;
  cursor: pointer;
}
.dropdown:hover .dropdown-menu {
  display: flex;
}
.dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  min-width: 180px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  z-index: 1000;
  flex-direction: column;
  overflow: hidden;
}
.dropdown-menu a,
.logout-link {
  color: #2c3e50 !important;
  padding: 12px 20px;
  text-decoration: none;
  font-size: 14px;
  text-align: left;
  border: none;
  background: none;
  width: 100%;
  cursor: pointer;
}
.auth-link {
  color: white;
  text-decoration: none;
  border: 2px solid #42b983;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: bold;
}
hr {
  border: 0;
  border-top: 1px solid #eee;
  margin: 0;
}
.main-content {
  padding: 40px 60px;
}
</style>
