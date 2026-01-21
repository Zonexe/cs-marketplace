// client/src/composables/useServiceActions.js
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

export function useServiceActions() {
  const auth = useAuthStore()

  const editPrice = async (service) => {
    const newPrice = prompt(`Изменить цену для "${service.title}":`, service.price)
    
    if (newPrice === null) return

    const priceValue = Number(newPrice)
    if (isNaN(priceValue) || priceValue <= 0) {
      alert("Пожалуйста, введите корректное число")
      return
    }

    try {
      await axios.patch(`http://localhost:3000/api/services/my${service.id}`, 
        { price: priceValue },
        { headers: { Authorization: `Bearer ${auth.token}` } }
      )
      
      service.price = priceValue
      alert("Цена обновлена")
    } catch (error) {
      console.error(error)
      alert("Ошибка: " + (error.response?.data?.error || "сервер недоступен"))
    }
  }

  // Здесь же можно создать и функцию удаления, так как она тоже дублируется!
  const deleteService = async (serviceId, servicesArray) => {
    if (!confirm('Вы точно хотите удалить эту услугу?')) return
    try {
      await axios.delete(`http://localhost:3000/api/services/${serviceId}`, {
        headers: { Authorization: `Bearer ${auth.token}` }
      })
      // Возвращаем отфильтрованный массив
      return servicesArray.value.filter(s => s.id !== serviceId)
    } catch (error) {
      alert('Ошибка при удалении')
      return servicesArray.value
    }
  }

  return { editPrice, deleteService }
}