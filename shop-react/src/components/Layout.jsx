import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useGarage } from '../context/GarageContext.js'
import AddCarModal from './AddCarModal.jsx'
import CursorFollower from './CursorFollower.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import NavigationDrawer from './NavigationDrawer.jsx'

function Layout() {
  const { pathname } = useLocation()
  const { addCar } = useGarage()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAddCarModalOpen, setIsAddCarModalOpen] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    function handlePointerMove(e) {
      const glow = document.getElementById('causticAmbientGlow')
      if (glow) {
        const x = (e.clientX / window.innerWidth) * 100
        const y = (e.clientY / window.innerHeight) * 100
        glow.style.setProperty('--glow-x', `${x}%`)
        glow.style.setProperty('--glow-y', `${y}%`)
      }
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [])

  return (
    <div className="veloce-exact-app">
      <div className="caustic-ambient-glow" id="causticAmbientGlow" aria-hidden="true" />
      <CursorFollower label="ВЫБЕРИТЕ УЗЕЛ" />

      <NavigationDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      />

      <AddCarModal
        isOpen={isAddCarModalOpen}
        onClose={() => setIsAddCarModalOpen(false)}
        onAddCar={addCar}
      />

      <Header
        onOpenAddCarModal={() => setIsAddCarModalOpen(true)}
        onToggleMenu={setIsMenuOpen}
      />

      <main>
        <Suspense
          fallback={
            <div className="container-xxl px-3 px-md-5 py-5 text-muted">
              Загрузка страницы…
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      <Footer onOpenAddCarModal={() => setIsAddCarModalOpen(true)} />
    </div>
  )
}

export default Layout
