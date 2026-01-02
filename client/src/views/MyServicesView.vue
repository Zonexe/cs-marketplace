<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const myServices = ref([])

// Функция загрузки ТОЛЬКО моих услуг
const fetchMyServices = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/my-services', {
      headers: {
        // Передаем токен, чтобы сервер знал, чьи услуги искать
        Authorization: `Bearer ${auth.token}`
      }
    })
    myServices.value = response.data
  } catch (error) {
    console.error('Ошибка при получении моих услуг:', error)
    if (error.response?.status === 401) {
      alert('Сессия истекла, пожалуйста, войдите снова')
    }
  }
}

// Функция удаления
const deleteService = async (serviceId) => {
  if (!confirm('Вы точно хотите удалить это объявление?')) return

  try {
    await axios.delete(`http://localhost:3000/api/services/${serviceId}`, {
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
    })
    
    // Мгновенно убираем из списка на экране
    myServices.value = myServices.value.filter(s => s.id !== serviceId)
  } catch (error) {
    alert('Не удалось удалить услугу')
  }
}

const editPrice = async (service) => {
  // 1. Открываем окно ввода. Второй аргумент (service.price) подставит текущую цену как значение по умолчанию.
  const newPrice = prompt(`Введите новую цену для "${service.title}":`, service.price);

  // 2. Если пользователь нажал "Отмена", prompt вернет null. Выходим из функции.
  if (newPrice === null) return;

  // 3. Превращаем текст в число и проверяем, что это не буквы
  const priceValue = Number(newPrice);
  if (isNaN(priceValue) || priceValue <= 0) {
    alert("Пожалуйста, введите корректное число больше нуля");
    return;
  }

  try {
    // 4. Отправляем запрос на бэкенд
    await axios.patch(`http://localhost:3000/api/services/${service.id}`, 
      { price: priceValue }, // Тело запроса
      { 
        headers: { 
          Authorization: `Bearer ${auth.token}` // Паспорт для бэкенда
        } 
      }
    );

    // 5. МАГИЯ Vue: Обновляем цену прямо в объекте
    // Так как массив services реактивный, цифра на экране изменится сама!
    service.price = priceValue;

    alert("Цена успешно изменена!");
  } catch (error) {
    console.error(error);
    alert("Не удалось изменить цену: " + (error.response?.data?.error || "ошибка сервера"));
  }
};

// Запускаем загрузку при открытии страницы
onMounted(fetchMyServices)
</script>

<template>
  <div class="my-services-container">
    <h1>Мои объявления</h1>
    
    <!-- Если услуг нет -->
    <div v-if="myServices.length === 0" class="empty-state">
      <p>У вас пока нет активных объявлений.</p>
      <RouterLink to="/add" class="btn-primary">Выставить первую услугу</RouterLink>
    </div>

    <!-- Список услуг -->
    <div class="list" v-else>
      <div v-for="item in myServices" :key="item.id" class="card">
        <div class="info">
          <h3>{{ item.title }}</h3>
          <p class="price">{{ item.price }} руб.</p>
        </div>
        <div class="actions">
          <button @click="deleteService(item.id)" class="delete-btn">Удалить</button>
          <button @click="editPrice(item)" class="edit-btn">Изменить цену</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-services-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.empty-state {
  text-align: center;
  margin-top: 50px;
}

.card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 12px;
  margin-bottom: 15px;
  background: white;
}

.price {
  font-weight: bold;
  color: #2c3e50;
}

.delete-btn {
  background: #ff4757;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}

.btn-primary {
  display: inline-block;
  background: #42b983;
  color: white;
  padding: 10px 20px;
  text-decoration: none;
  border-radius: 6px;
  margin-top: 10px;
}

.edit-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  margin-left: 10px; /* Чтобы не прилипала к кнопке удаления */
}

.edit-btn:hover {
  background: #2980b9;
}
</style>