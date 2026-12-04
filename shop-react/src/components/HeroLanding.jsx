import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import CursorFollower from './CursorFollower.jsx'

const heroNodes = [
  {
    id: 'engine',
    category: 'Двигатель и выхлоп',
    label: 'ДВИГАТЕЛЬ И ВЫХЛОП',
    sub: 'Поршневая группа и ГРМ',
    auraClass: 'aura--emerald',
    rgb: '20, 107, 66',
    imgSrc: '/img/hero/part-engine.webp',
    alt: 'Кристаллический поршень с шатуном',
    caption: 'ОТКРЫТЬ: ДВИГАТЕЛЬ И ВЫХЛОП',
  },
  {
    id: 'brakes',
    category: 'Тормозная система',
    label: 'ТОРМОЗНАЯ СИСТЕМА',
    sub: 'Диски, колодки и суппорты',
    auraClass: 'aura--ruby',
    rgb: '164, 11, 64',
    imgSrc: '/img/hero/part-brake.webp',
    alt: 'Кристаллический тормозной диск',
    caption: 'ОТКРЫТЬ: ТОРМОЗНАЯ СИСТЕМА',
  },
  {
    id: 'suspension',
    category: 'Подвеска и рулевое',
    label: 'ПОДВЕСКА И РУЛЕВОЕ',
    sub: 'Амортизаторы, рычаги и тяги',
    auraClass: 'aura--sapphire',
    rgb: '36, 75, 138',
    imgSrc: '/img/hero/part-suspension.webp',
    alt: 'Кристаллическая амортизаторная пружина',
    caption: 'ОТКРЫТЬ: ПОДВЕСКА И РУЛЕВОЕ',
  },
  {
    id: 'electrics',
    category: 'Электрика и свет',
    label: 'ЭЛЕКТРИКА И СВЕТ',
    sub: 'Зажигание, датчики и оптика',
    auraClass: 'aura--topaz',
    rgb: '212, 155, 39',
    imgSrc: '/img/hero/part-electrics.webp',
    alt: 'Кристаллическая свеча зажигания',
    caption: 'ОТКРЫТЬ: ЭЛЕКТРИКА И СВЕТ',
  },
  {
    id: 'filters',
    category: 'Фильтры и масла',
    label: 'ФИЛЬТРЫ И МАСЛА',
    sub: 'Масляные, воздушные и ТО',
    auraClass: 'aura--diamond',
    rgb: '91, 109, 130',
    imgSrc: '/img/hero/part-transmission.webp',
    alt: 'Шестерня трансмиссии с кристаллами',
    caption: 'ОТКРЫТЬ: ФИЛЬТРЫ И МАСЛА',
  },
]

function HeroLanding() {
  const stageRef = useRef(null)
  const [activeCaption, setActiveCaption] = useState('ОТКРЫТЬ КАТАЛОГ УЗЛОВ')
  const [activeNodeId, setActiveNodeId] = useState(null)
  const [noIntro] = useState(
    () => sessionStorage.getItem('veloceIntroSeen') === '1',
  )

  useEffect(() => {
    if (noIntro) return
    const timer = setTimeout(() => {
      sessionStorage.setItem('veloceIntroSeen', '1')
    }, 4200)
    return () => clearTimeout(timer)
  }, [noIntro])

  useEffect(() => {
    const hero = stageRef.current
    if (!hero) return

    let ticking = false
    function update() {
      const p = Math.min(
        Math.max(window.scrollY / (window.innerHeight * 0.85), 0),
        1,
      )
      hero.style.setProperty('--p', p.toFixed(3))
      ticking = false
    }

    function handleScroll() {
      if (!ticking) {
        requestAnimationFrame(update)
        ticking = true
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    update()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  function handleNodeEnter(node) {
    setActiveCaption(node.caption)
    setActiveNodeId(node.id)
    const glow = document.getElementById('causticAmbientGlow')
    if (glow) {
      glow.style.setProperty('--glow-color', `rgba(${node.rgb}, 0.08)`)
    }
  }

  function handleNodeLeave() {
    setActiveCaption('ОТКРЫТЬ КАТАЛОГ УЗЛОВ')
    setActiveNodeId(null)
  }

  function handleScrollHint(e) {
    e.preventDefault()
    const target = document.getElementById('catalog-anchor')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <>
      <CursorFollower
        stageRef={stageRef}
        hidden={activeNodeId !== null}
        label="ВЫБЕРИТЕ УЗЕЛ"
      />
      <section
        ref={stageRef}
        className={`choeur-hero-stage wc-ready ${noIntro ? 'no-intro' : ''}`}
      >

      {/* SVG-фильтр «акварель»: рваный край цветного пятна при наведении */}
      <svg
        width="0"
        height="0"
        style={{ position: 'absolute' }}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="emeraldBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ae092" />
            <stop offset="50%" stopColor="#146b42" />
            <stop offset="100%" stopColor="#07331e" />
          </linearGradient>
          <linearGradient id="sapphireBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6ba4f5" />
            <stop offset="50%" stopColor="#244b8a" />
            <stop offset="100%" stopColor="#0c1d3d" />
          </linearGradient>
        </defs>
        <filter
          id="watercolor"
          x="-35%"
          y="-35%"
          width="170%"
          height="170%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.03"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          <feGaussianBlur in="rough" stdDeviation="5" />
        </filter>
      </svg>

      {/* Контейнер экспозиции категорий узлов */}
      <div className="choeur-chapters-viewport">
        <div className="stones-chorus-showcase">
          {heroNodes.map((node) => (
            <Link
              key={node.id}
              to={`/category/${node.id}`}
              className={`stone-node-card ${activeNodeId === node.id ? 'active' : ''}`}
              onMouseEnter={() => handleNodeEnter(node)}
              onMouseLeave={handleNodeLeave}
            >
              <div className="gem-part-stage">
                <div className={`stone-gouache-aura ${node.auraClass}`} />
                <img
                  className="gem-part-img"
                  src={node.imgSrc}
                  alt={node.alt}
                  width="480"
                  height="540"
                  loading="eager"
                />
              </div>
              <span className="stone-node-label">{node.label}</span>
              <span className="stone-node-sub">{node.sub}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Монументальная русскоязычная типографика */}
      <div className="choeur-monumental-title">
        <div
          className={`choeur-discover-caption ${
            activeNodeId !== null ? 'is-visible' : ''
          }`}
        >
          {activeCaption}
        </div>
        <div className="line-top">
          <span className="word-italic">Инженерное</span>
          <span className="word-caps">СОВЕРШЕНСТВО</span>
        </div>
        <div className="line-bottom">
          <span className="word-italic">в каждой</span>
          <span className="word-caps">ДЕТАЛИ</span>
        </div>
        <div className="choeur-chapter-subtitle">ГЛАВА I • ЭКСПОЗИЦИЯ УЗЛОВ</div>
      </div>

      <a
        href="#catalog-anchor"
        className="hero-scroll-hint"
        onClick={handleScrollHint}
      >
        ПРОКРУТИТЕ ВНИЗ ↓
      </a>
    </section>
    </>
  )
}

export default HeroLanding
