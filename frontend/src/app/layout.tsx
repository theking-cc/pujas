import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '🏆 Plataforma de Subastas',
  description: 'Subastas en línea con microservicios, pagos integrados y pujas en tiempo real',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <nav className="bg-white shadow-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-primary">🏆 SubastasOnline</h1>
              </div>
              <div className="flex items-center gap-4">
                <button className="text-slate-600 hover:text-primary transition">Explorar</button>
                <button className="text-slate-600 hover:text-primary transition">Mis Subastas</button>
                <button className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition">
                  Ingresar
                </button>
              </div>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {children}
        </main>
        <footer className="bg-slate-900 text-white mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-3 gap-8">
              <div>
                <h3 className="font-bold mb-4">Sobre Nosotros</h3>
                <p className="text-slate-400">Plataforma de subastas moderna con tecnología de microservicios.</p>
              </div>
              <div>
                <h3 className="font-bold mb-4">Enlaces Rápidos</h3>
                <ul className="text-slate-400 space-y-2">
                  <li><a href="#" className="hover:text-white">Subastas</a></li>
                  <li><a href="#" className="hover:text-white">Ayuda</a></li>
                  <li><a href="#" className="hover:text-white">Contacto</a></li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold mb-4">Pagos Seguros</h3>
                <p className="text-slate-400">💳 Tarjeta | 🏦 Transferencia | 💰 MercadoPago</p>
              </div>
            </div>
            <div className="border-t border-slate-700 mt-8 pt-8 text-center text-slate-400">
              <p>&copy; 2026 SubastasOnline. Todos los derechos reservados.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
