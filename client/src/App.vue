<script setup>
import { useAuthStore } from './stores/auth'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()

const onLogout = () => {
  auth.logout()
  router.push('/auth')
}
</script>

<template>
  <header>
    <nav>
      <!-- СЛЕВА: Только Логотип -->
      <div class="nav-left">
        <RouterLink to="/" class="logo">CS-Marketplace</RouterLink>
        <RouterLink v-if="auth.token" to="/chats">💬 Сообщения</RouterLink>
      </div>

      <!-- СПРАВА: Всё остальное в твоем порядке -->
      <div class="nav-right">
        <template v-if="auth.token">
          <!-- 1. Мой маркет (выпадающий список) -->
          <div class="dropdown">
            <button class="dropdown-toggle">Мой маркет ▼</button>
            <div class="dropdown-menu">
              <RouterLink to="/my-services">📦 Мои услуги</RouterLink>
              <RouterLink to="/my-purchases">🛒 Мои покупки</RouterLink>
              <RouterLink to="/my-sales">💰 Мои продажи</RouterLink>
            </div>
          </div>

          <!-- 2. Выставить услугу (центральная кнопка) -->
          <RouterLink to="/add" class="add-btn">Выставить услугу</RouterLink>

          <!-- 3. Профиль (крайний справа) -->
          <div class="dropdown">
            <button class="dropdown-toggle profile-toggle">{{ auth.username }} ▼</button>
            <div class="dropdown-menu">
              <RouterLink to="/profile">👤 Профиль</RouterLink>
              <hr />
              <button @click="onLogout" class="logout-link">🚪 Выйти</button>
            </div>
          </div>
        </template>

        <!-- Если гость -->
        <template v-else>
          <RouterLink to="/auth" class="auth-link">Вход / Регистрация</RouterLink>
        </template>
      </div>
    </nav>
  </header>

  <main class="main-content">
    <RouterView />
  </main>
</template>

<style>
/* БАЗОВЫЕ СТИЛИ */
body {
  margin: 0;
  font-family: 'Segoe UI', Tahoma, sans-serif;
  background-color: #f4f7f6;
}

nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 60px; /* Увеличил отступы по бокам */
  height: 75px;
  background: #2c3e50;
  color: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.logo {
  font-size: 1.6rem;
  font-weight: bold;
  color: #42b983;
  text-decoration: none;
}

/* Правая группа элементов */
.nav-right {
  display: flex;
  align-items: center;
  gap: 20px; /* Расстояние между элементами */
}

/* Кнопка "Выставить услугу" */
.add-btn {
  background: #f1c40f;
  color: #2c3e50 !important;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  text-decoration: none;
  transition: all 0.2s ease;
}
.add-btn:hover {
  background: #e1b400;
  transform: translateY(-1px);
}

/* ЛОГИКА ВЫПАДАЮЩИХ СПИСКОВ (HOVER) */
.dropdown {
  position: relative;
  padding: 20px 0; /* Область для удержания мышки */
}

.dropdown-toggle {
  background: #34495e;
  border: 1px solid transparent;
  color: white;
  padding: 10px 18px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-family: inherit;
  transition: background 0.2s;
}
.dropdown-toggle:hover {
  background: #455d75;
}

.profile-toggle {
  border: 1px solid #42b983; /* Тонкая рамка для ника */
}

.dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  right: 0; /* Меню всегда прижато к правому краю кнопки */
  background: white;
  min-width: 180px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
  border-radius: 8px;
  z-index: 1000;
  flex-direction: column;
  overflow: hidden;
  margin-top: -10px; /* Чтобы меню было вплотную к области наведения */
}

.dropdown:hover .dropdown-menu {
  display: flex;
}

.dropdown-menu a,
.logout-link {
  color: #2c3e50 !important;
  padding: 14px 20px;
  text-decoration: none;
  font-size: 14px;
  text-align: left;
  border: none;
  background: none;
  width: 100%;
  cursor: pointer;
  box-sizing: border-box;
}

.dropdown-menu a:hover,
.logout-link:hover {
  background-color: #f1f1f1;
}
.logout-link {
  color: #e74c3c !important;
  font-weight: bold;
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
