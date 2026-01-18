<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { io } from 'socket.io-client'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const auth = useAuthStore()
const chatId = route.params.id

const chatInfo = ref(null) // Информация о чате (услуга, продавец)
const messages = ref([])
const newMessage = ref('')
const socket = ref(null)
const messagesContainer = ref(null)

// Автопрокрутка вниз
const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

// 1. Загрузка данных о самом чате (услуга, участники)
const fetchChatInfo = async () => {
  try {
    const res = await axios.get(`http://localhost:3000/api/chats/${chatId}`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
    chatInfo.value = res.data
  } catch (error) {
    console.error('Ошибка при получении инфо о чате:', error)
  }
}

// 2. Функция оплаты прямо из чата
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
    alert('Оплата прошла успешно! Заказ оформлен.')
  } catch (error) {
    alert(error.response?.data?.error || 'Ошибка при оплате')
  }
}

onMounted(async () => {
  // Загружаем инфо о чате и сообщения параллельно
  fetchChatInfo()

  const res = await axios.get(`http://localhost:3000/api/chats/${chatId}/messages`, {
    headers: { Authorization: `Bearer ${auth.token}` },
  })
  messages.value = res.data
  scrollToBottom()

  // Подключаемся к сокетам
  socket.value = io('http://localhost:3000')
  socket.value.emit('join_chat', chatId)

  socket.value.on('receive_message', (msg) => {
    messages.value.push(msg)
    scrollToBottom()
  })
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
    <!-- ВЕРХНИЙ БАННЕР С ОПЛАТОЙ -->
    <div v-if="chatInfo" class="service-banner">
      <div class="service-info">
        <span class="label">Сделка по услуге:</span>
        <h2 class="service-title">{{ chatInfo.Service?.title }}</h2>
        <span class="service-price">{{ chatInfo.Service?.price }} руб.</span>
      </div>

      <!-- Кнопку оплаты видит только покупатель -->
      <button v-if="auth.userId == chatInfo.buyerId" @click="confirmPurchase" class="pay-btn">
        Оплатить заказ
      </button>
    </div>

    <!-- ОКНО СООБЩЕНИЙ -->
    <div class="chat-window">
      <div class="messages" ref="messagesContainer">
        <div
          v-for="msg in messages"
          :key="msg.id"
          :class="['message', msg.senderId == auth.userId ? 'my' : 'others']"
        >
          <span class="sender-name">{{
            msg.sender?.username || (msg.senderId == auth.userId ? 'Вы' : 'Собеседник')
          }}</span>
          <p class="text">{{ msg.content }}</p>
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

/* Стили баннера оплаты */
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

.service-title {
  margin: 5px 0;
  font-size: 1.2rem;
  color: #2c3e50;
}
.service-price {
  color: #27ae60;
  font-weight: bold;
  font-size: 1.1rem;
}
.label {
  font-size: 0.8rem;
  color: #7f8c8d;
  text-transform: uppercase;
}

.pay-btn {
  background: #27ae60;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
  transition: background 0.2s;
}
.pay-btn:hover {
  background: #219150;
}

/* Стили окна чата */
.chat-window {
  height: 65vh;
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

.message {
  max-width: 75%;
  padding: 10px 15px;
  border-radius: 15px;
  position: relative;
}

.sender-name {
  font-size: 0.7rem;
  font-weight: bold;
  margin-bottom: 4px;
  display: block;
}

.my {
  align-self: flex-end;
  background: #42b983;
  color: white;
  border-bottom-right-radius: 2px;
}

.others {
  align-self: flex-start;
  background: white;
  color: #2c3e50;
  border: 1px solid #eee;
  border-bottom-left-radius: 2px;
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
