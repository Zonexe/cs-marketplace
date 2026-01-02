import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import AddServiceView from '../views/AddServiceView.vue' // 1. ПРОВЕРЬ ЭТОТ ИМПОРТ
import MyServicesView from '../views/MyServicesView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView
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
  ]
})

export default router