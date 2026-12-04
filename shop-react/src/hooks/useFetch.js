import { useEffect, useRef, useState } from 'react'

export function useFetch(loader, deps = [], options = {}) {
  const { enabled = true, onSuccess } = options
  const [attempt, setAttempt] = useState(0)
  const depsKey = JSON.stringify(deps)
  const requestKey = `${depsKey}:${attempt}`

  const [state, setState] = useState({
    requestKey: null,
    data: null,
    error: null,
  })

  const handlersRef = useRef({ loader, onSuccess })
  useEffect(() => {
    handlersRef.current = { loader, onSuccess }
  })

  useEffect(() => {
    if (!enabled) {
      return
    }

    const controller = new AbortController()
    let active = true

    handlersRef.current
      .loader(controller.signal)
      .then((result) => {
        if (active && !controller.signal.aborted) {
          setState({ requestKey, data: result, error: null })
          if (handlersRef.current.onSuccess) {
            handlersRef.current.onSuccess(result)
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          return
        }
        if (active && !controller.signal.aborted) {
          setState({ requestKey, data: null, error: err })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, enabled])

  function reload() {
    setAttempt((prev) => prev + 1)
  }

  const isLoading = enabled && state.requestKey !== requestKey

  return {
    data: state.data,
    error: state.error,
    isLoading,
    reload,
  }
}
