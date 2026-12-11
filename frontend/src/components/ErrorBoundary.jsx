import { Component } from 'react'
import { Link } from 'react-router'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary перехватил ошибку:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-xxl px-3 px-md-5 py-5">
          <div
            className="card border shadow-sm bg-white p-4 p-lg-5 mx-auto text-center"
            style={{ maxWidth: '560px' }}
            role="alert"
          >
            <div
              className="font-sans-luxury text-danger mb-2"
              style={{ fontSize: '0.78rem', letterSpacing: '0.12em' }}
            >
              СБОЙ ОТРИСОВКИ ИНТЕРФЕЙСА
            </div>
            <h1 className="font-serif-luxury fs-2 mb-3">Что-то пошло не так</h1>
            <p className="small text-muted mb-4">
              {this.state.error?.message ||
                'Произошла непредвиденная ошибка при отображении страницы.'}
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                className="btn-cartier btn-sm"
                onClick={this.handleReset}
              >
                ПОПРОБОВАТЬ СНОВА
              </button>
              <Link
                to="/"
                className="btn-cartier-dark btn-sm text-decoration-none"
                onClick={this.handleReset}
              >
                НА ГЛАВНУЮ
              </Link>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
