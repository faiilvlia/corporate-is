import { useEffect, useRef, useState } from 'react'

export function useFetch(loader, deps = []) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const depsKey = JSON.stringify(deps)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function run() {
      setIsLoading(true)
      setError(null)
      try {
        const result = await loaderRef.current(controller.signal)
        if (active && !controller.signal.aborted) {
          setData(result)
          setIsLoading(false)
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          return
        }
        if (active && !controller.signal.aborted) {
          setError(err)
          setIsLoading(false)
        }
      }
    }

    run()

    return () => {
      active = false
      controller.abort()
    }
  }, [depsKey, attempt])

  function reload() {
    setAttempt((prev) => prev + 1)
  }

  return { data, error, isLoading, reload }
}
