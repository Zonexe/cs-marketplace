<script setup>
import { useAuthStore } from './stores/auth'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()

// Функция для выхода из системы
const onLogout = () => {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <header>
    <nav>
      <div class="nav-left">
        <RouterLink to="/" class="logo">CS-Marketplace</RouterLink>
      </div>

      <div class="nav-right">
        <!-- Показываем, если ЗАЛОГИНЕН -->
        <template v-if="auth.token">
        <RouterLink to="/my-services">Мои услуги</RouterLink>
        <RouterLink to="/my-purchases">Мои покупки</RouterLink>
          <RouterLink to="/add" class="add-btn">Выставить услугу</RouterLink>

              <RouterLink to="/profile" class="welcome-link">
       Привет, <strong>{{ auth.username }}</strong>!
    </RouterLink>
          <button @click="onLogout" class="logout-btn">Выйти</button>
        </template>

        <!-- Показываем, если НЕ залогинен -->
        <template v-else>
<RouterLink v-if="!auth.token" to="/auth">Вход / Регистрация</RouterLink>
        </template>
      </div>
    </nav>
  </header>

  <!-- Здесь отображаются страницы (Главная, Логин, Добавление и т.д.) -->
  <main class="main-content">
    <RouterView />
  </main>
</template>

<style>
/* Общие стили для всего сайта */
body {
  margin: 0;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f4f7f6;
}

/* Навигационная панель */
nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 50px;
  background: #2c3e50;
  color: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.nav-left .logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #42b983;
  text-decoration: none;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-right a {
  color: white;
  text-decoration: none;
  font-weight: 500;
}

.nav-right a:hover {
  text-decoration: underline;
}

/* Кнопка "Выставить услугу" (твои стили) */
.add-btn {
  background: #f1c40f;
  color: black !important; /* Чтобы текст всегда был черным */
  padding: 8px 15px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: bold;
  text-decoration: none;
  transition: background 0.2s;
}

.add-btn:hover {
  background: #d4ac0d;
  text-decoration: none !important;
}

/* Кнопка выхода */
.logout-btn {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.logout-btn:hover {
  background: #c0392b;
}

.welcome-text {
  font-size: 0.95rem;
}

/* Контентная часть */
.main-content {
  padding: 20px 50px;
}

.welcome-link {
  color: white;
  text-decoration: none;
  margin-right: 15px;
  padding: 5px 10px;
  border-radius: 4px;
  transition: background 0.2s;
}

.welcome-link:hover {
  background: rgba(255, 255, 255, 0.1);
  text-decoration: none;
}
</style>
