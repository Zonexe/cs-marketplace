import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AuthView from '../views/AuthView.vue'
import ProfileView from '../views/ProfileView.vue'
import AddServiceView from '../views/AddServiceView.vue'
import MyServicesView from '../views/MyServicesView.vue'
import MyPurchasesView from '../views/MyPurchasesView.vue'
import MySalesView from '../views/MySalesView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/auth',
      name: 'auth',
      component: AuthView
    },
    {
      path: '/profile',
      name: 'profile',
      component: ProfileView
    },
    {
      path: '/add',
      name: 'add-service',
      component: AddServiceView
    },
    {
      path: '/my-services',
      name: 'my-services',
      component: MyServicesView
    },
    {
      path: '/my-purchases',
      name: 'my-purchases',
      component: MyPurchasesView
    },
    {
      path: '/my-sales',
      name: 'my-sales',
      component: MySalesView
    },
    
    // --- ВОТ СЮДА МЫ ДОБАВЛЯЕМ ЧАТЫ ---
    {
      path: '/chats',
      name: 'chats',
      // Мы используем ленивую загрузку (import внутри), это хорошо для скорости
      component: () => import('../views/ChatListView.vue')
    },
    {
      path: '/chats/:id',
      name: 'chat-detail',
      component: () => import('../views/ChatView.vue')
    }
  ]
})

export default router