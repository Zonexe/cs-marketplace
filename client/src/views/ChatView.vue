<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { io } from 'socket.io-client'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const auth = useAuthStore()
const chatId = route.params.id

const chatInfo = ref(null)
const messages = ref([])
const newMessage = ref('')
const socket = ref(null)
const messagesContainer = ref(null)
const orderInfo = ref(null)

// Для отзывов
const rating = ref(5)
const comment = ref('')
const hasReview = ref(false)

const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

// Загрузка информации о чате, заказе и наличии отзыва
const fetchChatInfo = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/api/chats/${chatId}`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    chatInfo.value = res.data.chat
    orderInfo.value = res.data.order
    hasReview.value = res.data.hasReview // Получаем статус отзыва из базы
  } catch (error) {
    console.error('Ошибка загрузки данных чата:', error)
  }
}

// Функции изменения статуса
const updateOrderStatus = async (newStatus) => {
  try {
    const res = await axios.patch(
      `http://localhost:3000/api/orders/${orderInfo.value.id}/status`,
      { newStatus },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    orderInfo.value = res.data
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка')
  }
}

const confirmPurchase = async () => {
  if (!confirm(`Оплатить услугу "${chatInfo.value.Service?.title}"?`)) return
  try {
    await axios.post(
      'http://localhost:3000/api/orders',
      { serviceId: chatInfo.value.serviceId },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    alert('Оплата прошла успешно!')
    fetchChatInfo()
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка при оплате')
  }
}

// Отправка отзыва
const sendReview = async () => {
  try {
    await axios.post(
      'http://localhost:3000/api/reviews',
      {
        serviceId: chatInfo.value.serviceId,
        rating: rating.value,
        comment: comment.value,
      },
      {
        headers: { Authorization: `Bearer ${auth.token}` },
      },
    )
    hasReview.value = true
    alert('Спасибо за отзыв!')
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка при отправке отзыва')
  }
}

const sendMessage = () => {
  if (!newMessage.value.trim()) return
  socket.value.emit('send_message', {
    chatId: Number(chatId),
    senderId: auth.userId,
    content: newMessage.value,
  })
  newMessage.value = ''
}

onMounted(async () => {
  await fetchChatInfo()

  // Загружаем сообщения
  const res = await axios.get(`http://localhost:3000/api/chats/${chatId}/messages`, {
    headers: { Authorization: `Bearer ${auth.token}` },
  })
  messages.value = res.data
  scrollToBottom()

  // Настройка сокетов (ОДИН РАЗ)
  socket.value = io('http://localhost:3000')
  socket.value.emit('join_chat', chatId)

  socket.value.on('receive_message', (msg) => {
    messages.value.push(msg)
    scrollToBottom()
  })

  socket.value.on('order_status_updated', (updatedOrder) => {
    orderInfo.value = updatedOrder
  })
})

// Отключаемся ОДИН РАЗ при выходе
onUnmounted(() => {
  if (socket.value) socket.value.disconnect()
})
</script>

<template>
  <div class="chat-page" v-if="chatInfo">
    <!-- ВЕРХНИЙ БЛОК: Имя собеседника -->
    <div class="chat-header">
      <RouterLink to="/chats" class="back-link">← Назад</RouterLink>
      <div class="interlocutor">
        Чат с
        <strong>{{
          auth.userId == chatInfo.buyerId ? chatInfo.seller?.username : chatInfo.buyer?.username
        }}</strong>
      </div>
    </div>

    <!-- БАННЕР СДЕЛКИ -->
    <div class="service-banner">
      <div class="service-info">
        <span class="label">Услуга:</span>
        <h3 class="service-title">{{ chatInfo.Service?.title }}</h3>
        <div v-if="orderInfo" class="status-badge-inline">Статус: {{ orderInfo.status }}</div>
      </div>

      <div class="banner-actions">
        <!-- Оплата -->
        <button
          v-if="!orderInfo && auth.userId == chatInfo.buyerId"
          @click="confirmPurchase"
          class="pay-btn"
        >
          Оплатить {{ chatInfo.Service?.price }} ₽
        </button>

        <!-- Выполнение (Продавец) -->
        <button
          v-if="orderInfo?.status === 'paid' && auth.userId == chatInfo.sellerId"
          @click="updateOrderStatus('delivered')"
          class="work-btn"
        >
          Я выполнил заказ
        </button>

        <!-- Подтверждение (Покупатель) -->
        <button
          v-if="orderInfo?.status === 'delivered' && auth.userId == chatInfo.buyerId"
          @click="updateOrderStatus('completed')"
          class="confirm-btn"
        >
          Подтвердить получение
        </button>

        <!-- Форма отзыва -->
        <div
          v-if="orderInfo?.status === 'completed' && auth.userId == chatInfo.buyerId && !hasReview"
          class="review-box"
        >
          <h4>Оцените работу:</h4>
          <div class="stars">
            <span
              v-for="n in 5"
              :key="n"
              :class="['star', { active: n <= rating }]"
              @click="rating = n"
              >★</span
            >
          </div>
          <textarea v-model="comment" placeholder="Напишите отзыв..."></textarea>
          <button @click="sendReview" class="send-review-btn">Отправить отзыв</button>
        </div>

        <div v-else-if="hasReview" class="review-done">✅ Вы оставили отзыв</div>
      </div>
    </div>

    <!-- ОКНО ЧАТА -->
    <div class="chat-window">
      <div class="messages" ref="messagesContainer">
        <div v-for="msg in messages" :key="msg.id" class="message-wrapper">
          <div v-if="msg.type === 'system'" class="system-message">{{ msg.content }}</div>
          <div v-else :class="['message', msg.senderId == auth.userId ? 'my' : 'others']">
            <span class="sender-name">{{
              msg.sender?.username || (msg.senderId == auth.userId ? 'Вы' : 'Собеседник')
            }}</span>
            <p class="text">{{ msg.content }}</p>
          </div>
        </div>
      </div>

      <div class="input-area">
        <input v-model="newMessage" @keyup.enter="sendMessage" placeholder="Введите сообщение..." />
        <button @click="sendMessage" class="send-btn">Отправить</button>
      </div>
    </div>
  </div>
  <div v-else class="loading">Загрузка чата...</div>
</template>

<style scoped>
.chat-page {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

/* Заголовок чата */
.chat-header {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 10px;
  background: white;
  border-radius: 12px;
  border: 1px solid #ddd;
}
.back-link {
  text-decoration: none;
  color: #3498db;
  font-weight: bold;
}
.interlocutor {
  font-size: 1.1rem;
}

/* Баннер */
.service-banner {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  background: white;
  padding: 20px;
  border-radius: 12px;
  border: 1px solid #ddd;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}
.service-title {
  margin: 5px 0;
  font-size: 1.1rem;
}
.label {
  font-size: 0.8rem;
  color: #888;
  text-transform: uppercase;
}
.status-badge-inline {
  font-size: 0.8rem;
  color: #3498db;
  font-weight: bold;
  text-transform: uppercase;
  margin-top: 5px;
}

/* Кнопки */
.pay-btn {
  background: #27ae60;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}
.work-btn {
  background: #f1c40f;
  color: #2c3e50;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}
.confirm-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}

/* Блок отзыва */
.review-box {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 10px;
  border: 1px solid #eee;
  margin-top: 10px;
  width: 250px;
}
.review-box h4 {
  margin: 0 0 10px 0;
  font-size: 0.9rem;
}
.stars {
  font-size: 1.5rem;
  color: #ccc;
  cursor: pointer;
  margin-bottom: 10px;
}
.star.active {
  color: #f1c40f;
}
textarea {
  width: 100%;
  height: 60px;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid #ddd;
  margin-bottom: 10px;
  resize: none;
  font-family: inherit;
  font-size: 0.8rem;
  box-sizing: border-box;
}
.send-review-btn {
  width: 100%;
  padding: 8px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
.review-done {
  color: #27ae60;
  font-weight: bold;
  font-size: 0.9rem;
  margin-top: 10px;
}

/* Окно сообщений */
.chat-window {
  height: 50vh;
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 12px;
  border: 1px solid #ddd;
  overflow: hidden;
}
.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f9f9f9;
}
.message-wrapper {
  display: flex;
  flex-direction: column;
}
.system-message {
  align-self: center;
  background: #f1f2f6;
  color: #57606f;
  padding: 6px 15px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: bold;
  margin: 10px 0;
  border: 1px solid #dfe4ea;
}
.message {
  max-width: 75%;
  padding: 10px 15px;
  border-radius: 15px;
}
.my {
  align-self: flex-end;
  background: #42b983;
  color: white;
}
.others {
  align-self: flex-start;
  background: white;
  border: 1px solid #eee;
}
.sender-name {
  font-size: 0.7rem;
  font-weight: bold;
  margin-bottom: 4px;
  display: block;
}
.input-area {
  padding: 20px;
  background: white;
  border-top: 1px solid #eee;
  display: flex;
  gap: 10px;
}
input {
  flex: 1;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #ddd;
  outline: none;
}
.send-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
}
</style>
