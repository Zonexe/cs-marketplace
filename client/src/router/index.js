import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AddServiceView from '../views/AddServiceView.vue' // 1. ПРОВЕРЬ ЭТОТ ИМПОРТ
import MyServicesView from '../views/MyServicesView.vue'
import ProfileView from '../views/ProfileView.vue'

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
  component: () => import('../views/AuthView.vue')
},
    // 2. ПРОВЕРЬ ЭТОТ БЛОК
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
  path: '/profile',
  name: 'profile',
  component: ProfileView
},
{
  path: '/my-purchases',
  name: 'my-purchases',
  component: () => import('../views/MyPurchasesView.vue')
},
  ]
})

export default router