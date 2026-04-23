'use client'

import { useState, useEffect } from 'react'
import axios from 'axios'

interface Auction {
  id: string
  title: string
  description: string
  startPrice: number
  currentPrice: number
  image?: string
  endDate: string
  sellerId: string
}

export default function Home() {
  const [auctions, setAuctions] = useState<Auction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAuctions()
  }, [])

  const fetchAuctions = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auctions/public`,
        { params: { status: 'active' } }
      )
      setAuctions(response.data)
      setLoading(false)
    } catch (err) {
      console.error('Error fetching auctions:', err)
      setError('Error al cargar subastas')
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-primary to-secondary text-white rounded-2xl p-12 mb-12">
        <div className="max-w-2xl">
          <h1 className="text-5xl font-bold mb-4">Bienvenido a SubastasOnline</h1>
          <p className="text-xl mb-6 text-blue-100">
            Plataforma de subastas en línea con pujas en tiempo real, pagos seguros y microservicios escalables.
          </p>
          <div className="flex gap-4">
            <button className="bg-white text-primary px-6 py-3 rounded-lg font-bold hover:bg-blue-50 transition">
              Explorar Subastas
            </button>
            <button className="border-2 border-white text-white px-6 py-3 rounded-lg font-bold hover:bg-white/10 transition">
              Crear Subasta
            </button>
          </div>
        </div>
      </div>

      {/* Características */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition">
          <div className="text-3xl mb-4">⚡</div>
          <h3 className="text-xl font-bold mb-2">Tiempo Real</h3>
          <p className="text-slate-600">Pujas en vivo con actualizaciones instantáneas mediante WebSocket.</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition">
          <div className="text-3xl mb-4">💳</div>
          <h3 className="text-xl font-bold mb-2">Pagos Seguros</h3>
          <p className="text-slate-600">Múltiples formas de pago: MercadoPago, tarjeta y transferencia bancaria.</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition">
          <div className="text-3xl mb-4">🔒</div>
          <h3 className="text-xl font-bold mb-2">Seguridad</h3>
          <p className="text-slate-600">Autenticación con JWT y arquitectura de microservicios.</p>
        </div>
      </div>

      {/* Subastas Activas */}
      <div>
        <h2 className="text-3xl font-bold mb-8">Subastas Activas</h2>
        
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">⏳</div>
            <p className="ml-2">Cargando subastas...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {!loading && auctions.length === 0 && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded">
            No hay subastas activas en este momento.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {auctions.map((auction) => (
            <div key={auction.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition transform hover:-translate-y-1">
              {/* Imagen placeholder */}
              <div className="bg-gradient-to-br from-blue-400 to-purple-500 h-48 flex items-center justify-center text-white text-4xl">
                {auction.image || '📦'}
              </div>
              
              <div className="p-4">
                <h3 className="text-lg font-bold mb-2 truncate">{auction.title}</h3>
                <p className="text-slate-600 text-sm mb-4 line-clamp-2">{auction.description}</p>
                
                <div className="border-t pt-4">
                  <div className="flex justify-between mb-3">
                    <span className="text-slate-600 text-sm">Precio Inicial</span>
                    <span className="font-bold text-sm">${auction.startPrice}</span>
                  </div>
                  <div className="flex justify-between mb-4">
                    <span className="text-slate-600 text-sm">Precio Actual</span>
                    <span className="font-bold text-lg text-primary">${auction.currentPrice}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    <button className="flex-1 bg-primary text-white py-2 rounded hover:bg-blue-600 transition font-medium text-sm">
                      Pujar
                    </button>
                    <button className="flex-1 border border-primary text-primary py-2 rounded hover:bg-blue-50 transition font-medium text-sm">
                      Detalles
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sección de Pagos */}
      <div className="bg-white rounded-lg shadow-md p-8 mt-12">
        <h2 className="text-3xl font-bold mb-6">Métodos de Pago</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border-2 border-slate-200 rounded-lg p-6 hover:border-primary transition cursor-pointer">
            <div className="text-4xl mb-4">💳</div>
            <h3 className="text-xl font-bold mb-2">Tarjeta de Crédito</h3>
            <p className="text-slate-600">Visa, Mastercard, American Express</p>
          </div>
          <div className="border-2 border-slate-200 rounded-lg p-6 hover:border-primary transition cursor-pointer">
            <div className="text-4xl mb-4">🏦</div>
            <h3 className="text-xl font-bold mb-2">Transferencia</h3>
            <p className="text-slate-600">Transferencia bancaria directa</p>
          </div>
          <div className="border-2 border-slate-200 rounded-lg p-6 hover:border-primary transition cursor-pointer">
            <div className="text-4xl mb-4">💰</div>
            <h3 className="text-xl font-bold mb-2">MercadoPago</h3>
            <p className="text-slate-600">Billetera digital y más</p>
          </div>
        </div>
      </div>
    </div>
  )
}
