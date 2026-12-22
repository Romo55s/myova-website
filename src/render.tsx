import { renderToString } from 'react-dom/server'
import App from './App'
import { schema } from './data'
export function render() {
  return { html: renderToString(<App />), schema }
}
