import { useEffect, useRef, useState } from 'react'

function CursorFollower({ stageRef, hidden = false, label = 'ВЫБЕРИТЕ УЗЕЛ' }) {
  const followerRef = useRef(null)
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    const stage = stageRef?.current
    if (!stage) return

    let mouseX = 0
    let mouseY = 0
    let posX = 0
    let posY = 0
    let initialized = false
    let animationFrameId

    function syncInitial(e) {
      mouseX = e.clientX
      mouseY = e.clientY
      if (!initialized) {
        posX = mouseX
        posY = mouseY
        initialized = true
      }
    }

    function handleEnter(e) {
      syncInitial(e)
      setIsActive(true)
    }

    function handleLeave() {
      setIsActive(false)
      initialized = false
    }

    function handleMouseMove(e) {
      syncInitial(e)
      setIsActive(true)
    }

    function animate() {
      if (initialized) {
        posX += (mouseX - posX) * 0.28
        posY += (mouseY - posY) * 0.28

        if (followerRef.current) {
          followerRef.current.style.transform = `translate3d(${posX - 14}px, ${posY - 14}px, 0)`
        }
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
