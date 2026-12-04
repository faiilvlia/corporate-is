import { useEffect, useRef, useState } from 'react'

function CursorFollower({ stageRef, hidden = false, label = 'ВЫБЕРИТЕ УЗЕЛ' }) {
  const followerRef = useRef(null)
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    const stage = stageRef?.current
    if (!stage) return

    let mouseX = window.innerWidth * 0.5
    let mouseY = window.innerHeight * 0.5
    let posX = mouseX
    let posY = mouseY
    let animationFrameId

    function handleEnter() {
      setIsActive(true)
    }

    function handleLeave() {
      setIsActive(false)
    }

    function handleMouseMove(e) {
      mouseX = e.clientX
      mouseY = e.clientY
      setIsActive(true)
    }

    function animate() {
      posX += (mouseX - posX) * 0.14
      posY += (mouseY - posY) * 0.14

      if (followerRef.current) {
        followerRef.current.style.transform = `translate3d(${posX + 18}px, ${posY - 14}px, 0)`
      }

      animationFrameId = requestAnimationFrame(animate)
    }

    stage.addEventListener('mouseenter', handleEnter)
    stage.addEventListener('mouseleave', handleLeave)
    stage.addEventListener('mousemove', handleMouseMove)
    animate()

    return () => {
      stage.removeEventListener('mouseenter', handleEnter)
      stage.removeEventListener('mouseleave', handleLeave)
      stage.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [stageRef])

  return (
    <div
      ref={followerRef}
      className={`choeur-cursor-follower ${isActive ? 'is-active' : ''} ${
        hidden ? 'is-hidden-on-node' : ''
      }`}
      aria-hidden="true"
    >
      <span className="cursor-ring" />
      <span className="cursor-text">{label}</span>
    </div>
  )
}

export default CursorFollower
