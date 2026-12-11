import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigation } from 'react-router'
import { useGarage } from '../context/GarageContext.js'
import AddCarModal from './AddCarModal.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import NavigationDrawer from './NavigationDrawer.jsx'

function Layout() {
  const { pathname } = useLocation()
  const navigation = useNavigation()
  const { addCar } = useGarage()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isAddCarModalOpen, setIsAddCarModalOpen] = useState(false)
  const isNavigating = navigation.state !== 'idle'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const header = document.querySelector('.cartier-floating-header')
    if (!header) return

    function updateHeaderHeight() {
      document.documentElement.style.setProperty(
        '--header-h',
        `${header.offsetHeight}px`,
      )
    }

    updateHeaderHeight()
    let observer = null
    if (window.ResizeObserver) {
      observer = new ResizeObserver(updateHeaderHeight)
      observer.observe(header)
    }
    window.addEventListener('resize', updateHeaderHeight)

    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', updateHeaderHeight)
    }
  }, [])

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
      {isNavigating && (
        <div
          className="veloce-route-progress"
          role="progressbar"
          aria-label="Загрузка страницы"
        />
      )}
      <div className="caustic-ambient-glow" id="causticAmbientGlow" aria-hidden="true" />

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
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="container-xxl px-3 px-md-5 py-5 text-muted">
                Загрузка страницы…
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      <Footer onOpenAddCarModal={() => setIsAddCarModalOpen(true)} />
    </div>
  )
}

export default Layout
