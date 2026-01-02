<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const services = ref([])

// 1. Получение списка всех услуг
const getServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/services')
    services.value = response.data
  } catch (error) {
    console.error('Ошибка при получении услуг:', error)
  }
}

// 2. Функция удаления услуги
const deleteService = async (serviceId) => {
  if (!confirm('Вы точно хотите удалить эту услугу?')) return

  try {
    await axios.delete(`http://localhost:3000/api/services/${serviceId}`, {
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
    })

    services.value = services.value.filter((s) => s.id !== serviceId)
    alert('Услуга удалена')
  } catch (error) {
    console.error('Ошибка при удалении:', error)
    alert('Не удалось удалить: ' + (error.response?.data?.error || 'Ошибка сервера'))
  }
}

// 3. Функция редактирования цены (то, чего не хватало в скрипте)
const editPrice = async (service) => {
  const newPrice = prompt(`Изменить цену для "${service.title}":`, service.price)
  
  if (newPrice === null) return // Если нажали "Отмена"

  const priceValue = Number(newPrice)
  if (isNaN(priceValue) || priceValue <= 0) {
    alert("Пожалуйста, введите корректное число больше нуля")
    return
  }

  try {
    await axios.patch(`http://localhost:3000/api/services/${service.id}`, 
      { price: priceValue },
      { 
        headers: { 
          Authorization: `Bearer ${auth.token}` 
        } 
      }
    )

    // Обновляем цену в интерфейсе без перезагрузки
    service.price = priceValue
    alert("Цена успешно обновлена")
  } catch (error) {
    console.error(error)
    alert("Ошибка при обновлении цены: " + (error.response?.data?.error || "сервер недоступен"))
  }
}

onMounted(getServices)
</script>

<template>
  <div class="home">
    <h1>Витрина услуг</h1>

    <div class="list">
      <div v-for="item in services" :key="item.id" class="card">
        <div class="card-content">
          <h3>{{ item.title }}</h3>
          <p>
            Цена: <strong>{{ item.price }} руб.</strong>
          </p>
          <p class="seller">Продавец: {{ item.User?.username || 'Неизвестен' }}</p>
        </div>

        <!-- Контейнер для кнопок управления (видны только владельцу) -->
        <div class="actions" v-if="auth.userId == item.userId">
          <button @click="editPrice(item)" class="edit-btn">
            Изменить цену
          </button>
          <button @click="deleteService(item.id)" class="delete-btn">
            Удалить
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.card {
  border: 1px solid #ddd;
  padding: 20px;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  transition: transform 0.2s;
}

.card:hover {
  transform: translateY(-2px);
}

.card-content h3 {
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 1.2rem;
}

.seller {
  font-size: 0.9rem;
  color: #7f8c8d;
  margin: 5px 0 0 0;
}

.actions {
  display: flex;
  gap: 10px;
}

/* Стили кнопок */
.delete-btn, .edit-btn {
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
  transition: opacity 0.2s;
}

.delete-btn {
  background-color: #ff4d4d;
  color: white;
}

.edit-btn {
  background-color: #3498db;
  color: white;
}

.delete-btn:hover, .edit-btn:hover {
  opacity: 0.8;
}

/* Адаптивность для мобилок */
@media (max-width: 600px) {
  .card {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  .actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>