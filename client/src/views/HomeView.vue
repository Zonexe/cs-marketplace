<script setup>
import { ref, onMounted, watch } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useServiceActions } from '../composables/useServiceActions'
import { useRouter } from 'vue-router'
import { io } from 'socket.io-client'

const auth = useAuthStore()
const router = useRouter()
const { editPrice, deleteService } = useServiceActions()

// Состояние данных
const services = ref([])
const categories = ref([])
const selectedCategoryId = ref(null)
const searchQuery = ref('')
const sortBy = ref('newest')
const currentPage = ref(1)
const totalPages = ref(1)

// 1. Загрузка категорий (игр)
const getCategories = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/categories')
    categories.value = response.data
  } catch (error) {
    console.error('Ошибка загрузки категорий:', error)
  }
}

// 2. Загрузка услуг с фильтрами и пагинацией
const getServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/services', {
      params: {
        categoryId: selectedCategoryId.value,
        search: searchQuery.value,
        sort: sortBy.value,
        page: currentPage.value,
      },
    })
    // Сервер теперь возвращает объект {services: [...], totalPages: X}
    services.value = response.data.services
    totalPages.value = response.data.totalPages
  } catch (error) {
    console.error('Ошибка загрузки услуг:', error)
  }
}
const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
    getServices()
  }
}

// Функция для перехода на следующую страницу
const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    getServices()
  }
}

// 3. Следим за фильтрами: если они меняются, идем на 1 страницу и обновляем список
watch([selectedCategoryId, sortBy, searchQuery], () => {
  currentPage.value = 1
  getServices()
})

// 4. Обертка для удаления
const handleDelete = async (id) => {
  services.value = await deleteService(id, services)
}

// 5. Покупка (создание чата)
const buyService = async (serviceId) => {
  try {
    const response = await axios.post(
      'http://localhost:3000/api/chats',
      { serviceId },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    if (response.data.id) {
      router.push(`/chats/${response.data.id}`)
    }
  } catch (error) {
    alert('Ошибка при создании чата')
  }
}

onMounted(async () => {
  await getCategories()
  await getServices()

  // Подключаем сокеты для живого обновления
  const socket = io('http://localhost:3000')
  socket.on('new_service_created', (newService) => {
    // Добавляем новую услугу в начало, если не включены фильтры
    if (!selectedCategoryId.value && !searchQuery.value) {
      services.value.unshift(newService)
    }
  })
})
</script>

<template>
  <div class="home">
    <h1>Витрина услуг CS2</h1>

    <!-- ПАНЕЛЬ ПОИСКА И СОРТИРОВКИ -->
    <div class="toolbar">
      <div class="search-box">
        <input
          v-model="searchQuery"
          @input="getServices"
          type="text"
          placeholder="Найти услугу..."
        />
      </div>

      <select v-model="sortBy" class="sort-select">
        <option value="newest">Сначала новые</option>
        <option value="price_asc">Дешевле</option>
        <option value="price_desc">Дороже</option>
        <option value="rating">Лучший рейтинг</option>
      </select>
    </div>

    <!-- КНОПКИ КАТЕГОРИЙ -->
    <div class="filters">
      <button :class="{ active: selectedCategoryId === null }" @click="selectedCategoryId = null">
        Все услуги
      </button>
      <button
        v-for="cat in categories"
        :key="cat.id"
        :class="{ active: selectedCategoryId === cat.id }"
        @click="selectedCategoryId = cat.id"
      >
        {{ cat.name }}
      </button>
    </div>

    <!-- СПИСОК КАРТОЧЕК -->
    <div class="list">
      <div v-if="services.length === 0" class="empty-msg">Объявлений не найдено.</div>

      <div v-for="item in services" :key="item.id" class="card">
        <div class="card-content">
          <span class="category-badge">{{ item.Category?.name || 'Без категории' }}</span>
          <h3>{{ item.title }}</h3>
          <p>
            Цена: <strong>{{ item.price }} руб.</strong>
          </p>
          <p class="seller">
            Продавец: <strong>{{ item.User?.username }}</strong>
            <span v-if="item.User?.reviewsCount > 0" class="rating-badge">
              ⭐ {{ item.User.rating }} ({{ item.User.reviewsCount }})
            </span>
          </p>
        </div>

        <div class="actions">
          <!-- Если я владелец -->
          <template v-if="auth.token && auth.userId == item.userId">
            <button @click="editPrice(item)" class="edit-btn">Изменить</button>
            <button @click="handleDelete(item.id)" class="delete-btn">Удалить</button>
          </template>

          <!-- Если я покупатель -->
          <button v-else-if="auth.token" @click="buyService(item.id)" class="buy-btn">
            Купить
          </button>

          <!-- Если гость -->
          <span v-else class="login-hint">Войдите, чтобы купить</span>
        </div>
      </div>
    </div>

    <!-- ПАГИНАЦИЯ -->
    <div class="pagination" v-if="totalPages > 1">
      <button :disabled="currentPage === 1" @click="prevPage">← Назад</button>

      <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>

      <button :disabled="currentPage === totalPages" @click="nextPage">Вперед →</button>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}
.toolbar {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}
.search-box {
  flex: 1;
}
.search-box input {
  width: 100%;
  padding: 12px 20px;
  border-radius: 10px;
  border: 1px solid #ddd;
  outline: none;
}
.sort-select {
  padding: 10px;
  border-radius: 10px;
  border: 1px solid #ddd;
  cursor: pointer;
}

.filters {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}
.filters button {
  padding: 8px 18px;
  border-radius: 20px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  transition: 0.2s;
}
.filters button.active {
  background: #42b983;
  color: white;
  border-color: #42b983;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}
.card {
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.category-badge {
  font-size: 10px;
  font-weight: bold;
  background: #f0f2f5;
  padding: 4px 8px;
  border-radius: 4px;
  margin-bottom: 10px;
  display: inline-block;
}
.rating-badge {
  color: #f1c40f;
  font-weight: bold;
  margin-left: 8px;
  font-size: 0.9rem;
}
.seller {
  color: #7f8c8d;
  font-size: 0.9rem;
}
.actions {
  display: flex;
  gap: 10px;
}

.edit-btn {
  background: #3498db;
  color: white;
}
.delete-btn {
  background: #e74c3c;
  color: white;
}
.buy-btn {
  background: #27ae60;
  color: white;
}
.edit-btn,
.delete-btn,
.buy-btn {
  border: none;
  padding: 10px 18px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  margin-top: 30px;
}
.pagination button {
  padding: 10px 20px;
  border-radius: 8px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
}
.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.empty-msg {
  text-align: center;
  padding: 50px;
  color: #999;
  font-style: italic;
}
</style>
