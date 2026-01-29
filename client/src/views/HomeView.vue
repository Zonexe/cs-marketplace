<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useServiceActions } from '../composables/useServiceActions'
import { useRouter } from 'vue-router'
import { io } from 'socket.io-client'

const auth = useAuthStore()
const services = ref([])
const categories = ref([])
const selectedCategoryId = ref(null)
const router = useRouter() // 2. Инициализируем

const { editPrice, deleteService } = useServiceActions()

// 1. Загрузка всех данных (Услуги + Категории)
const fetchData = async () => {
  try {
    const [resServices, resCategories] = await Promise.all([
      axios.get('http://localhost:3000/api/services'),
      axios.get('http://localhost:3000/api/categories'),
    ])
    services.value = resServices.data
    categories.value = resCategories.data
  } catch (error) {
    console.error('Ошибка при загрузке данных:', error)
  }
}

// 2. ФИЛЬТРАЦИЯ (Магия Vue)
// Этот список автоматически пересчитывается, когда меняется selectedCategoryId
const filteredServices = computed(() => {
  if (!selectedCategoryId.value) {
    return services.value // Если ничего не выбрано, показываем ВСЁ
  }
  return services.value.filter((s) => s.categoryId === selectedCategoryId.value)
})

// 3. Обертка для удаления
const handleDelete = async (id) => {
  services.value = await deleteService(id, services)
}

// 4. Функция покупки
// Убедись, что функция называется buyService
const buyService = async (serviceId) => {
  try {
    const response = await axios.post(
      'http://localhost:3000/api/chats',
      { serviceId },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )

    const chatId = response.data.id
    if (chatId) {
      router.push(`/chats/${chatId}`)
    }
  } catch (error) {
    console.error(error)
    alert('Ошибка при создании чата')
  }
}

onMounted(async () => {
  await fetchData() // Твоя старая функция загрузки

  // Подключаемся к сокетам
  const socket = io('http://localhost:3000')

  // Слушаем событие создания новой услуги
  socket.on('new_service_created', (newService) => {
    console.log('Пришла новая услуга через сокеты!', newService)

    // unshift добавляет элемент в НАЧАЛО массива (сверху списка)
    services.value.unshift(newService)
  })
})
</script>

<template>
  <div class="home">
    <h1>Витрина услуг CS2</h1>

    <!-- БЛОК ФИЛЬТРОВ -->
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

    <!-- СПИСОК УСЛУГ (используем filteredServices) -->
    <div class="list">
      <div v-if="filteredServices.length === 0" class="empty-msg">
        В этой категории пока нет объявлений.
      </div>

      <div v-for="item in filteredServices" :key="item.id" class="card">
        <div class="card-content">
          <!-- Бейджик категории -->
          <span class="category-badge">{{ item.Category?.name || 'Без категории' }}</span>

          <h3>{{ item.title }}</h3>
          <p>
            Цена: <strong>{{ item.price }} руб.</strong>
          </p>
          <p class="seller">
            Продавец: <strong>{{ item.User?.username }}</strong>
            <!-- Показываем рейтинг, только если был хотя бы один отзыв -->
            <span v-if="item.User?.reviewsCount > 0" class="rating-badge">
              ⭐ {{ item.User.rating }} ({{ item.User.reviewsCount }})
            </span>
            <span v-else class="new-seller">Новый продавец</span>
          </p>
        </div>

        <div class="actions">
          <!-- Кнопки управления для владельца -->
          <template v-if="auth.token && auth.userId == item.userId">
            <button @click="editPrice(item)" class="edit-btn">Изменить</button>
            <button @click="handleDelete(item.id)" class="delete-btn">Удалить</button>
          </template>

          <!-- Кнопка купить для остальных -->
          <button v-else-if="auth.token" @click="buyService(item.id)" class="buy-btn">
            Купить
          </button>

          <span v-else class="login-hint">Войдите, чтобы купить</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

/* Стили фильтров */
.filters {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.filters button {
  padding: 10px 20px;
  border-radius: 25px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.filters button:hover {
  border-color: #42b983;
}

.filters button.active {
  background: #42b983;
  color: white;
  border-color: #42b983;
  box-shadow: 0 4px 10px rgba(66, 185, 131, 0.3);
}
.rating-badge {
  color: #f1c40f;
  font-weight: bold;
  margin-left: 8px;
  font-size: 0.85rem;
}
.new-seller {
  font-size: 0.75rem;
  color: #95a5a6;
  margin-left: 8px;
  font-style: italic;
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
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}

.category-badge {
  display: inline-block;
  font-size: 10px;
  font-weight: bold;
  text-transform: uppercase;
  background: #f0f2f5;
  color: #606266;
  padding: 4px 10px;
  border-radius: 4px;
  margin-bottom: 10px;
}

.card-content h3 {
  margin: 0 0 5px 0;
  color: #2c3e50;
}
.seller {
  color: #7f8c8d;
  font-size: 0.9rem;
}
.actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

/* Кнопки */
.edit-btn {
  background-color: #3498db;
  color: white;
}
.delete-btn {
  background-color: #e74c3c;
  color: white;
}
.buy-btn {
  background-color: #27ae60;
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

.empty-msg {
  text-align: center;
  padding: 40px;
  color: #95a5a6;
  font-style: italic;
}
</style>
