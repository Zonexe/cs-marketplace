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

const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const fetchChatInfo = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/api/chats/${chatId}`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    // Бэкенд теперь возвращает объект { chat, order }
    chatInfo.value = res.data.chat
    orderInfo.value = res.data.order
  } catch (error) {
    console.error('Ошибка при получении инфо о чате:', error)
  }
}

const updateOrderStatus = async (newStatus) => {
  try {
    const res = await axios.patch(
      `http://localhost:3000/api/orders/${orderInfo.value.id}/status`,
      { newStatus },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    orderInfo.value = res.data // Обновляем статус локально
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка')
  }
}

const confirmPurchase = async () => {
  if (
    !confirm(
      `Оплатить услугу "${chatInfo.value.Service.title}" за ${chatInfo.value.Service.price} руб.?`,
    )
  )
    return

  try {
    await axios.post(
      'http://localhost:3000/api/orders',
      { serviceId: chatInfo.value.serviceId },
      { headers: { Authorization: `Bearer ${auth.token}` } },
    )
    alert('Оплата прошла успешно!')
    fetchChatInfo() // Обновляем данные, чтобы появилась кнопка выполнения
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка при оплате')
  }
}

onMounted(async () => {
  // 1. Загружаем инфо
  await fetchChatInfo()

  // 2. Загружаем сообщения
  const res = await axios.get(`http://localhost:3000/api/chats/${chatId}/messages`, {
    headers: { Authorization: `Bearer ${auth.token}` },
  })
  messages.value = res.data
  scrollToBottom()

  // 3. Подключаем сокет
  socket.value = io('http://localhost:3000')
  socket.value.emit('join_chat', chatId)

  // --- ВОТ ТУТ МЫ СЛУШАЕМ СОБЫТИЯ ---

  // Слушаем новые сообщения
  socket.value.on('receive_message', (msg) => {
    messages.value.push(msg)
    scrollToBottom()
  })

  // СЛУШАЕМ ОБНОВЛЕНИЕ СТАТУСА (Добавь это сюда!)
  socket.value.on('order_status_updated', (updatedOrder) => {
    console.log('Статус заказа изменился!', updatedOrder.status)
    orderInfo.value = updatedOrder // Vue сам перерисует кнопки!
  })
})

// А при выходе — просто отключаемся
onUnmounted(() => {
  if (socket.value) socket.value.disconnect()
})

const sendMessage = () => {
  if (!newMessage.value.trim()) return
  socket.value.emit('send_message', {
    chatId: Number(chatId),
    senderId: auth.userId,
    content: newMessage.value,
  })
  newMessage.value = ''
}

onUnmounted(() => {
  if (socket.value) socket.value.disconnect()
})
</script>

<template>
  <div class="chat-page">
    <!-- БАННЕР СДЕЛКИ -->
    <div v-if="chatInfo" class="service-banner">
      <div class="service-info">
        <h2 class="service-title">{{ chatInfo.Service?.title }}</h2>
        <div v-if="orderInfo" class="status-text">
          Статус заказа: <strong>{{ orderInfo.status }}</strong>
        </div>
      </div>

      <div class="banner-actions">
        <!-- Кнопка 1: ОПЛАТИТЬ (для покупателя) -->
        <button
          v-if="!orderInfo && auth.userId == chatInfo.buyerId"
          @click="confirmPurchase"
          class="pay-btn"
        >
          Оплатить {{ chatInfo.Service?.price }} руб.
        </button>

        <!-- Кнопка 2: ВЫПОЛНИЛ (для продавца) -->
        <button
          v-if="orderInfo?.status === 'paid' && auth.userId == chatInfo.sellerId"
          @click="updateOrderStatus('delivered')"
          class="work-btn"
        >
          Я выполнил заказ
        </button>

        <!-- Кнопка 3: ПОДТВЕРДИТЬ (для покупателя) -->
        <button
          v-if="orderInfo?.status === 'delivered' && auth.userId == chatInfo.buyerId"
          @click="updateOrderStatus('completed')"
          class="confirm-btn"
        >
          Подтвердить выполнение
        </button>
      </div>
    </div>

    <!-- ОКНО ЧАТА -->
    <div class="chat-window">
      <div class="messages" ref="messagesContainer">
        <div v-for="msg in messages" :key="msg.id" class="message-wrapper">
          <!-- Системное сообщение -->
          <div v-if="msg.type === 'system'" class="system-message">
            {{ msg.content }}
          </div>

          <!-- Обычное сообщение -->
          <div v-else :class="['message', msg.senderId == auth.userId ? 'my' : 'others']">
            <span class="sender-name">{{
              msg.sender?.username || (msg.senderId == auth.userId ? 'Вы' : 'Собеседник')
            }}</span>
            <p class="text">{{ msg.content }}</p>
          </div>
        </div>
      </div>

      <div class="input-area">
        <input
          v-model="newMessage"
          @keyup.enter="sendMessage"
          placeholder="Напишите сообщение..."
        />
        <button @click="sendMessage" class="send-btn">Отправить</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-page {
  max-width: 800px;
  margin: 0 auto;
}

/* СТИЛИ БАННЕРА */
.service-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 15px 25px;
  border-radius: 12px;
  margin-bottom: 20px;
  border: 1px solid #ddd;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}
.status-text {
  font-size: 0.9rem;
  color: #666;
}
.status-text strong {
  color: #3498db;
  text-transform: uppercase;
}

/* КНОПКИ СТАТУСА */
.pay-btn {
  background: #27ae60;
  color: white;
}
.work-btn {
  background: #f1c40f;
  color: #2c3e50;
}
.confirm-btn {
  background: #3498db;
  color: white;
}

.pay-btn,
.work-btn,
.confirm-btn {
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
}

/* ЧАТ */
.chat-window {
  height: 60vh;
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
