<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const chats = ref([])

onMounted(async () => {
  const res = await axios.get('http://localhost:3000/api/chats', {
    headers: { Authorization: `Bearer ${auth.token}` },
  })
  chats.value = res.data
})
</script>

<template>
  <div class="chat-list">
    <h1>Мои сообщения</h1>
    <div v-for="chat in chats" :key="chat.id" class="chat-item">
      <RouterLink :to="`/chats/${chat.id}`">
        <div class="chat-info">
          <strong>{{ chat.Service?.title }}</strong>
          <p>
            Собеседник:
            {{ auth.userId == chat.buyerId ? chat.seller?.username : chat.buyer?.username }}
          </p>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.chat-item {
  padding: 15px;
  border-bottom: 1px solid #eee;
  background: white;
  margin-bottom: 5px;
  border-radius: 8px;
}
.chat-item a {
  text-decoration: none;
  color: inherit;
}
</style>
